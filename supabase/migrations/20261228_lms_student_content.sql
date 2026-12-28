-- The portal content is one row (site_content, key 'lms'). The professor gets all of it.
-- A student gets a copy without:
--   * the questions of quizzes that are locked, not yet released, or 100/150-mark and not open to them
--   * flashcards and materials still saved as drafts
--   * other students' quiz access choices

-- Release times are typed in India time and saved without a time zone.
create or replace function private.release_time_passed(value text)
returns boolean
language plpgsql
stable
set search_path = ''
set timezone = 'Asia/Kolkata'
as $$
begin
  return coalesce(value, '') = '' or value::timestamptz <= now();
exception when others then
  return false;
end $$;

revoke execute on function private.release_time_passed(text) from public;

create or replace function public.lms_content()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
  full_content jsonb;
  finished jsonb;
  access_mode text;
  can_take_full boolean;
  visible_contents jsonb;
  visible_cards jsonb;
begin
  if private.is_professor() then
    return (select data from public.site_content where key = 'lms');
  end if;

  -- A professor who has not passed the second step gets an error, never a cut-down copy they could save
  if not exists (
    select 1 from public.profiles where id = me and status = 'approved' and role <> 'professor'
  ) then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  select data into full_content from public.site_content where key = 'lms';
  if full_content is null then
    return null;
  end if;

  -- Same rule as canTakeFullQuiz in LmsDashboard.jsx
  access_mode := full_content -> 'fullQuizAccessMap' ->> me::text;
  if access_mode = 'allowed' then
    can_take_full := true;
  elsif access_mode = 'blocked' then
    can_take_full := false;
  else
    select data -> 'completedIds' into finished from public.student_progress where student_id = me;
    can_take_full := exists (
      select 1 from jsonb_array_elements(full_content -> 'contents') c
      where c ->> 'type' = 'quiz' and c ->> 'isWeeklyQuiz' = 'true' and finished ? (c ->> 'id')
    );
  end if;

  select coalesce(jsonb_agg(
    case
      when c ->> 'type' = 'quiz' and (
        coalesce(c ->> 'isLocked', '') = 'true'
        or not private.release_time_passed(c ->> 'releaseAt')
        or (not can_take_full and (
          coalesce(c ->> 'isFullQuiz', '') = 'true'
          or case when c ->> 'quizMarks' ~ '^[0-9]{1,6}$' then (c ->> 'quizMarks')::int >= 100 else false end
        ))
      )
      then (c - 'questions') || '{"needsAccess": true}'
      else c
    end order by position), '[]')
  into visible_contents
  from jsonb_array_elements(full_content -> 'contents') with ordinality as t(c, position)
  where c ->> 'published' is distinct from 'false';

  select coalesce(jsonb_agg(c order by position), '[]')
  into visible_cards
  from jsonb_array_elements(full_content -> 'flashcards') with ordinality as t(c, position)
  where c ->> 'published' is distinct from 'false';

  return full_content || jsonb_build_object(
    'contents', visible_contents,
    'flashcards', visible_cards,
    'fullQuizAccessMap',
      case when access_mode is null then '{}'::jsonb else jsonb_build_object(me::text, access_mode) end
  );
end $$;

revoke execute on function public.lms_content() from public, anon;
grant execute on function public.lms_content() to authenticated;
