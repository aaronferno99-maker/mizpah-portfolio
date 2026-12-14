-- 14 Dec 2026
-- 1. "Remember this device": after the professor passes the 6-digit code, the browser can keep a
--    long random device key for 30 days. A later password sign-in from the same browser hands the
--    key to use_remembered_device(), which marks that one session as trusted, so the code is not
--    asked again on that device. Other devices still need the code. Only a hash of the key is kept.
-- 2. Student quiz progress moves from each browser into public.student_progress, so the professor
--    sees the same analytics on every device.

create table if not exists private.trusted_devices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  token_hash text not null unique,
  label text,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);

create table if not exists private.trusted_sessions (
  session_id uuid primary key references auth.sessions (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  device_id uuid not null references private.trusted_devices (id) on delete cascade,
  expires_at timestamptz not null
);

create index if not exists trusted_devices_user_idx on private.trusted_devices (user_id);
create index if not exists trusted_sessions_device_idx on private.trusted_sessions (device_id);
create index if not exists trusted_sessions_user_idx on private.trusted_sessions (user_id);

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
    or exists (
      select 1 from private.trusted_sessions t
      where t.session_id = nullif((select auth.jwt() ->> 'session_id'), '')::uuid
        and t.user_id = (select auth.uid())
        and t.expires_at > now()
    )
  );
$function$;

-- Called right after the 6-digit code was accepted. Returns the device key to keep in this browser.
create or replace function public.remember_this_device(label text default null)
 returns text
 language plpgsql
 volatile security definer
 set search_path to ''
as $function$
declare
  device_key text;
begin
  if coalesce(auth.jwt() ->> 'aal', '') <> 'aal2' or not private.is_professor() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  delete from private.trusted_devices where user_id = auth.uid() and expires_at <= now();
  -- Keep at most 10 remembered devices; the oldest is forgotten first
  delete from private.trusted_devices where id in (
    select id from private.trusted_devices where user_id = auth.uid()
    order by created_at desc offset 9
  );
  device_key := encode(extensions.gen_random_bytes(32), 'hex');
  insert into private.trusted_devices (user_id, token_hash, label, expires_at)
  values (auth.uid(), encode(extensions.digest(device_key, 'sha256'), 'hex'), left(label, 120),
          now() + interval '30 days');
  return device_key;
end;
$function$;

-- Called after a password sign-in. True when this browser's key is valid, and then this session
-- counts as having passed the code until the key expires.
create or replace function public.use_remembered_device(device_key text)
 returns boolean
 language plpgsql
 volatile security definer
 set search_path to ''
as $function$
declare
  device private.trusted_devices;
  sid uuid := nullif(auth.jwt() ->> 'session_id', '')::uuid;
begin
  if auth.uid() is null or sid is null or device_key is null or length(device_key) <> 64 then
    return false;
  end if;
  select * into device from private.trusted_devices
  where user_id = auth.uid()
    and token_hash = encode(extensions.digest(device_key, 'sha256'), 'hex')
    and expires_at > now();
  if not found then
    return false;
  end if;
  insert into private.trusted_sessions (session_id, user_id, device_id, expires_at)
  values (sid, auth.uid(), device.id, device.expires_at)
  on conflict (session_id) do update set device_id = excluded.device_id, expires_at = excluded.expires_at;
  return true;
end;
$function$;

-- Forgets this browser (used when the professor unticks "remember" or on a shared computer).
create or replace function public.forget_this_device(device_key text)
 returns void
 language sql
 volatile security definer
 set search_path to ''
as $function$
  delete from private.trusted_devices
  where user_id = auth.uid()
    and token_hash = encode(extensions.digest(device_key, 'sha256'), 'hex');
$function$;

revoke all on function public.remember_this_device(text) from public, anon;
revoke all on function public.use_remembered_device(text) from public, anon;
revoke all on function public.forget_this_device(text) from public, anon;
grant execute on function public.remember_this_device(text) to authenticated;
grant execute on function public.use_remembered_device(text) to authenticated;
grant execute on function public.forget_this_device(text) to authenticated;

-- Student progress, one row per student
create table if not exists public.student_progress (
  student_id uuid primary key references public.profiles (id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.student_progress enable row level security;

revoke all on public.student_progress from anon;
grant select, insert, update on public.student_progress to authenticated;

create policy "Student reads own progress, professor reads all"
  on public.student_progress for select to authenticated
  using (student_id = (select auth.uid()) or (select private.is_professor()));

create policy "Approved student saves own progress"
  on public.student_progress for insert to authenticated
  with check (student_id = (select auth.uid()) and (select private.is_approved()));

create policy "Approved student updates own progress"
  on public.student_progress for update to authenticated
  using (student_id = (select auth.uid()) and (select private.is_approved()))
  with check (student_id = (select auth.uid()) and (select private.is_approved()));
