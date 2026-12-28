-- Security check, 28 Dec 2026. NOT YET APPLIED to the live database.
-- Apply this before deploying the matching student-signup and professor-setup functions: they
-- refuse everyone while take_rate_limit() is missing.
--
-- Until now the only limits were site-wide, so one person could use up everybody's sign-ups or CV
-- requests, and cv_unlock() could be asked without end.

create table if not exists private.rate_limits (
  bucket text not null,
  who_hash text not null, -- hash of the visitor's address, not the address itself
  window_start timestamptz not null,
  hits integer not null,
  primary key (bucket, who_hash, window_start)
);
create index if not exists rate_limits_window_idx on private.rate_limits (window_start);
alter table private.rate_limits enable row level security;
revoke all on private.rate_limits from public, anon, authenticated;

-- Counts one try. True while `who` has made at most max_hits tries in the current window.
create or replace function private.take_rate_limit(bucket text, who text, max_hits integer, window_seconds integer)
returns boolean
language plpgsql
volatile security definer
set search_path = ''
as $$
#variable_conflict use_variable
declare
  started timestamptz := to_timestamp(floor(extract(epoch from now()) / window_seconds) * window_seconds);
  total integer;
begin
  insert into private.rate_limits as r (bucket, who_hash, window_start, hits)
  values (bucket, encode(sha256(convert_to(who, 'utf8')), 'hex'), started, 1)
  on conflict on constraint rate_limits_pkey do update set hits = r.hits + 1
  returning r.hits into total;

  -- Old counts are of no use; clear them now and then
  if random() < 0.02 then
    delete from private.rate_limits r where r.window_start < now() - interval '2 days';
  end if;
  return total <= max_hits;
end;
$$;
revoke all on function private.take_rate_limit(text, text, integer, integer) from public, anon, authenticated;

-- The same, for the Edge Functions only (they sign in with the service role).
create or replace function public.take_rate_limit(bucket text, who text, max_hits integer, window_seconds integer)
returns boolean
language sql
volatile security definer
set search_path = ''
as $$
  select private.take_rate_limit(bucket, who, max_hits, window_seconds);
$$;
revoke all on function public.take_rate_limit(text, text, integer, integer) from public, anon, authenticated;
grant execute on function public.take_rate_limit(text, text, integer, integer) to service_role;

-- The visitor's address for a direct API call, or null when it is not known.
create or replace function private.visitor_ip()
returns text
language sql
stable
set search_path = ''
as $$
  select nullif(btrim(coalesce(
    h ->> 'cf-connecting-ip',
    split_part(h ->> 'x-forwarded-for', ',', 1)
  )), '')
  from (select nullif(current_setting('request.headers', true), '')::json as h) headers;
$$;
revoke all on function private.visitor_ip() from public, anon, authenticated;

-- CV requests: 5 an hour for one visitor, as well as 30 an hour for the whole site. The professor
-- also uses this to approve an email directly, and is not limited.
create or replace function public.request_cv(name text, email text, institution text, purpose text)
returns void
language plpgsql
security definer
set search_path to ''
as $function$
#variable_conflict use_column
declare
  ip text := private.visitor_ip();
begin
  if coalesce(length(btrim(request_cv.name)), 0) not between 1 and 100
     or coalesce(length(btrim(request_cv.email)), 0) not between 3 and 254
     or btrim(request_cv.email) !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$'
     or length(coalesce(request_cv.institution, '')) > 150
     or length(coalesce(request_cv.purpose, '')) > 300 then
    raise exception 'invalid' using errcode = '22023';
  end if;
  if not private.is_professor() then
    if ip is not null and not private.take_rate_limit('request_cv', ip, 5, 3600) then
      raise exception 'busy' using errcode = 'P0001';
    end if;
    if (select count(*) from public.cv_requests r where r.created_at > now() - interval '1 hour') >= 30 then
      raise exception 'busy' using errcode = 'P0001';
    end if;
  end if;
  insert into public.cv_requests as r (name, email, institution, purpose)
  values (btrim(request_cv.name), lower(btrim(request_cv.email)),
          btrim(coalesce(request_cv.institution, '')), btrim(coalesce(request_cv.purpose, '')))
  on conflict (lower(email)) do update
    set name = excluded.name, institution = excluded.institution, purpose = excluded.purpose
    where r.status = 'pending';
end $function$;

-- "Am I approved?": 20 checks an hour for one visitor and 500 for the whole site, so nobody can
-- run through a list of emails or codes.
create or replace function public.cv_unlock(value text)
returns boolean
language plpgsql
volatile security definer
set search_path to ''
as $function$
declare
  ip text := private.visitor_ip();
begin
  if value is null or length(value) > 254 then
    return false;
  end if;
  if (ip is not null and not private.take_rate_limit('cv_unlock', ip, 20, 3600))
     or not private.take_rate_limit('cv_unlock', 'whole site', 500, 3600) then
    raise exception 'busy' using errcode = 'P0001';
  end if;
  return exists (select 1 from public.cv_requests where lower(email) = lower(btrim(value)) and status = 'approved')
      or exists (select 1 from public.cv_access_codes where code = upper(btrim(value)));
end $function$;

-- Doubt tutor: at most 6 questions a minute, on top of the daily allowance. Returns -2 for "too
-- fast"; the function deployed today reads any negative number as "allowance used".
create or replace function public.take_tutor_question(daily_limit integer default 20)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  today date := (now() at time zone 'Asia/Kolkata')::date;
  used integer;
  cap integer := least(greatest(coalesce(daily_limit, 20), 1), 50);
begin
  if uid is null or not private.is_approved() then
    return null;
  end if;
  if not private.take_rate_limit('tutor', uid::text, 6, 60) then
    return -2;
  end if;

  insert into private.tutor_usage (user_id, day, questions)
  values (uid, today, 0)
  on conflict (user_id, day) do nothing;

  update private.tutor_usage
     set questions = questions + 1
   where user_id = uid and day = today and questions < cap
  returning questions into used;

  if used is null then
    return -1;
  end if;

  delete from private.tutor_usage where day < today - 30;
  return cap - used;
end;
$$;
