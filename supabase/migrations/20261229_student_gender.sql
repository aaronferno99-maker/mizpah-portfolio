-- Asks students their gender at sign-up. Only the student and the professor can read it: the
-- existing policy on public.profiles already limits each student to their own row.
-- Apply before deploying the matching student-signup function and website.
alter table public.profiles
  add column if not exists gender text
  constraint profiles_gender_check check (gender in ('female', 'male', 'other', 'undisclosed'));

create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  p text := right(regexp_replace(coalesce(m ->> 'phone', ''), '\D', '', 'g'), 10);
  g text := m ->> 'gender';
begin
  insert into public.profiles (id, email, full_name, phone, district, gender)
  values (
    new.id,
    lower(new.email),
    nullif(left(btrim(coalesce(m ->> 'full_name', '')), 100), ''),
    case when p ~ '^[6-9][0-9]{9}$' then p end,
    nullif(left(btrim(coalesce(m ->> 'district', '')), 60), ''),
    case when g in ('female', 'male', 'other', 'undisclosed') then g end
  );
  return new;
end $$;

-- Students who joined before the question existed answer it once inside the portal. Students can't
-- update their profile directly, so this changes that one answer and nothing else.
create or replace function private.set_my_gender(value text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if value is null or value not in ('female', 'male', 'other', 'undisclosed') then
    raise exception 'Invalid gender' using errcode = '22023';
  end if;
  update public.profiles set gender = value
  where id = (select auth.uid()) and role = 'student';
end $$;

create or replace function public.set_my_gender(value text)
returns void
language sql
security invoker
set search_path = ''
as $$ select private.set_my_gender(value) $$;

revoke execute on function private.set_my_gender(text) from public, anon;
revoke execute on function public.set_my_gender(text) from public, anon;
grant execute on function private.set_my_gender(text) to authenticated;
grant execute on function public.set_my_gender(text) to authenticated;
