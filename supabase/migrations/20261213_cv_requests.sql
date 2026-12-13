-- Applied to the live database on 13 Dec 2026.
-- CV requests used to be kept only in the visitor's own browser (Mizpah never saw them), and the
-- approved list sat in the public website content. Now requests are stored privately; visitors can
-- only send one and ask "am I approved?".
create table public.cv_requests (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 100),
  email text not null check (char_length(email) <= 254 and email ~ '^[^\s@]+@[^\s@]+\.[^\s@]+$'),
  institution text not null default '' check (char_length(institution) <= 150),
  purpose text not null default '' check (char_length(purpose) <= 300),
  status text not null default 'pending' check (status in ('pending', 'approved', 'declined')),
  created_at timestamptz not null default now()
);
create unique index cv_requests_email_key on public.cv_requests (lower(email));
alter table public.cv_requests enable row level security;
revoke all on public.cv_requests from anon, authenticated;
grant select, delete on public.cv_requests to authenticated;
grant update (status) on public.cv_requests to authenticated;
create policy "Professor reads CV requests" on public.cv_requests for select to authenticated
  using ((select private.is_professor()));
create policy "Professor reviews CV requests" on public.cv_requests for update to authenticated
  using ((select private.is_professor())) with check ((select private.is_professor()));
create policy "Professor removes CV requests" on public.cv_requests for delete to authenticated
  using ((select private.is_professor()));

create table public.cv_access_codes (
  code text primary key check (code ~ '^[A-Z0-9-]{8,40}$'),
  created_at timestamptz not null default now()
);
alter table public.cv_access_codes enable row level security;
revoke all on public.cv_access_codes from anon, authenticated;
grant select, insert, delete on public.cv_access_codes to authenticated;
create policy "Professor manages CV codes" on public.cv_access_codes for all to authenticated
  using ((select private.is_professor())) with check ((select private.is_professor()));

-- Visitors send a request through this function only (at most 30 an hour site-wide).
create or replace function public.request_cv(name text, email text, institution text, purpose text)
 returns void
 language plpgsql
 security definer
 set search_path to ''
as $function$
#variable_conflict use_column
begin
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

-- Answers only yes or no, so the approved list stays private.
create or replace function public.cv_unlock(value text)
 returns boolean
 language sql
 stable security definer
 set search_path to ''
as $function$
  select exists (select 1 from public.cv_requests where lower(email) = lower(btrim(value)) and status = 'approved')
      or exists (select 1 from public.cv_access_codes where code = upper(btrim(value)));
$function$;

revoke all on function public.request_cv(text, text, text, text) from public;
revoke all on function public.cv_unlock(text) from public;
grant execute on function public.request_cv(text, text, text, text) to anon, authenticated;
grant execute on function public.cv_unlock(text) to anon, authenticated;

-- Keep everyone approved so far
insert into public.cv_requests (name, email, status)
select 'Approved earlier', lower(e), 'approved'
from public.site_content, jsonb_array_elements_text(coalesce(data -> 'approvedCvEmails', '[]'::jsonb)) e
where key = 'portfolio'
on conflict do nothing;
