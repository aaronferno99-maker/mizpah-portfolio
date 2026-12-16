-- Security review, 16 Dec 2026.

-- 1. Signed-in users only need read/insert/update/delete (still limited by row-level security).
--    TRUNCATE skips row-level security entirely, so nobody outside the server should hold it.
revoke truncate, trigger, references on all tables in schema public from anon, authenticated;
alter default privileges in schema public revoke truncate, trigger, references on tables from anon, authenticated;

-- 2. CV requests come from anyone on the internet: cap the size of each field so the list can't be
--    flooded with huge text, and reject obviously broken email addresses.
create or replace function public.request_cv(name text, email text, institution text, purpose text)
returns void
language plpgsql
security definer
set search_path to ''
as $function$
#variable_conflict use_column
begin
  if coalesce(length(btrim(request_cv.name)), 0) not between 1 and 120
     or coalesce(length(btrim(request_cv.email)), 0) not between 3 and 254
     or btrim(request_cv.email) !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$'
     or length(coalesce(request_cv.institution, '')) > 200
     or length(coalesce(request_cv.purpose, '')) > 1000 then
    raise exception 'invalid' using errcode = '22023';
  end if;
  if (select count(*) from public.cv_requests r where r.created_at > now() - interval '1 hour') >= 30 then
    raise exception 'busy' using errcode = 'P0001';
  end if;
  insert into public.cv_requests as r (name, email, institution, purpose)
  values (btrim(request_cv.name), lower(btrim(request_cv.email)),
          btrim(coalesce(request_cv.institution, '')), btrim(coalesce(request_cv.purpose, '')))
  on conflict (lower(email)) do update
    set name = excluded.name, institution = excluded.institution, purpose = excluded.purpose
    where r.status = 'pending';
end $function$;

-- 3. A student's saved progress is a small record; refuse anything absurdly large.
alter table public.student_progress
  drop constraint if exists student_progress_data_size,
  add constraint student_progress_data_size check (pg_column_size(data) < 200000) not valid;
