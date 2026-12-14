-- Applied to the live database on 13 Dec 2026.
-- Once the professor has a verified authenticator app, every professor right (editing the site,
-- uploading media, reading and reviewing students, CV requests) needs a session that passed the
-- 6-digit code (aal2). A stolen password alone can no longer change the website.
create or replace function private.is_professor()
 returns boolean
 language sql
 stable security definer
 set search_path to ''
as $function$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'professor' and status = 'approved'
  ) and (
    coalesce((select auth.jwt() ->> 'aal'), '') = 'aal2'
    or not exists (
      select 1 from auth.mfa_factors f
      where f.user_id = (select auth.uid()) and f.status = 'verified'
    )
  );
$function$;
