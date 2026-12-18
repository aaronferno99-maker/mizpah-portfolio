-- Paper 1 doubt tutor: counts AI questions per student per day (India time) so the free
-- Gemini quota is shared fairly. Only the doubt-tutor Edge Function calls take_tutor_question,
-- using the student's own sign-in, so a student can only spend their own allowance.

create table if not exists private.tutor_usage (
  user_id uuid not null references public.profiles (id) on delete cascade,
  day date not null,
  questions integer not null default 0,
  primary key (user_id, day)
);

revoke all on private.tutor_usage from public, anon, authenticated;

-- Returns how many AI questions are left today after this one, or -1 when the allowance is used up.
-- Returns null when the caller is not an approved portal account.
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

revoke all on function public.take_tutor_question(integer) from public, anon;
grant execute on function public.take_tutor_question(integer) to authenticated;
