-- Quiz answers stay on the server until a student has answered.
-- 1. lms_content() no longer sends correct options or explanations of a quiz the student has not
--    finished. quiz_check() marks one question (chalkboard and 50-mark quizzes, which show the answer
--    straight away) and quiz_submit() marks the whole quiz.
-- 2. Finished quizzes are recorded here by the server, so "finish a weekly quiz first" can't be faked
--    by editing student_progress.
-- Apply once the site that uses it is live: older pages mark quizzes in the browser and need the answers.

create table private.quiz_attempts (
  student_id uuid not null references public.profiles (id) on delete cascade,
  quiz_id text not null,
  picks jsonb not null default '{}'::jsonb, -- { question number from 0: chosen option }
  correct integer,
  total integer,
  finished_at timestamptz,
  primary key (student_id, quiz_id)
);
alter table private.quiz_attempts enable row level security;
revoke all on private.quiz_attempts from public, anon, authenticated;

-- Quizzes finished before this change keep their review page
insert into private.quiz_attempts (student_id, quiz_id, picks, correct, total, finished_at)
select p.student_id, r.key,
  case when jsonb_typeof(r.value -> 'answers') = 'object' then r.value -> 'answers' else '{}'::jsonb end,
  case when r.value ->> 'correctCount' ~ '^[0-9]{1,4}$' then (r.value ->> 'correctCount')::int end,
  case when r.value ->> 'total' ~ '^[0-9]{1,4}$' then (r.value ->> 'total')::int end,
  p.updated_at
from public.student_progress p
cross join lateral jsonb_each(
  case when jsonb_typeof(p.data -> 'quizResults') = 'object' then p.data -> 'quizResults' else '{}'::jsonb end
) r
where jsonb_typeof(r.value) = 'object';

-- May this student open the 100 / 150-mark quizzes?
create function private.can_take_full_quiz(student uuid, full_content jsonb)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select case full_content -> 'fullQuizAccessMap' ->> student::text
    when 'allowed' then true
    when 'blocked' then false
    else exists (
      select 1
      from private.quiz_attempts a
      join jsonb_array_elements(full_content -> 'contents') c on c ->> 'id' = a.quiz_id
      where a.student_id = student and a.finished_at is not null
        and c ->> 'type' = 'quiz' and c ->> 'isWeeklyQuiz' = 'true'
    )
  end;
$$;

-- Is this quiz open right now to a student with that access?
create function private.quiz_is_open(quiz jsonb, can_take_full boolean)
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce(quiz ->> 'isLocked', '') <> 'true'
    and private.release_time_passed(quiz ->> 'releaseAt')
    and (can_take_full or not (
      coalesce(quiz ->> 'isFullQuiz', '') = 'true'
      or case when quiz ->> 'quizMarks' ~ '^[0-9]{1,6}$' then (quiz ->> 'quizMarks')::int >= 100 else false end
    ));
$$;

-- The quiz, when the signed-in student may take it now. Raises 'not allowed' otherwise.
create function private.open_quiz_for_me(wanted text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
  full_content jsonb;
  quiz jsonb;
begin
  if exists (select 1 from public.profiles where id = me and status = 'approved' and role <> 'professor') then
    select data into full_content from public.site_content where key = 'lms';
    select c into quiz from jsonb_array_elements(full_content -> 'contents') c
    where c ->> 'id' = wanted and c ->> 'type' = 'quiz' and c ->> 'published' is distinct from 'false'
      and jsonb_typeof(c -> 'questions') = 'array'
    limit 1;
  end if;
  if quiz is null or not private.quiz_is_open(quiz, private.can_take_full_quiz(me, full_content)) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  return quiz;
end $$;

-- Quizzes that show the answer after each question. Same rule as isDailyQuiz and isFiftyMarkQuiz on the site.
create function private.quiz_marks_as_you_go(quiz jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select coalesce(quiz ->> 'daily', '') = 'true'
    or case when coalesce(quiz ->> 'quizLayout', '') <> '' then quiz ->> 'quizLayout' = 'fifty'
       else coalesce(quiz ->> 'quizMarks', '') = '50' end;
$$;

create function private.answer_key(question jsonb)
returns jsonb
language sql
immutable
set search_path = ''
as $$
  select jsonb_build_object(
    'correctIndex', question -> 'correctIndex',
    'explanation', question -> 'explanation',
    'keywords', question -> 'keywords'
  );
$$;

-- Marks one question. The first choice counts; asking again returns that same choice.
create function public.quiz_check(quiz_id text, question integer, choice integer)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
  quiz jsonb := private.open_quiz_for_me(quiz_check.quiz_id);
  q jsonb;
  saved jsonb;
begin
  q := quiz -> 'questions' -> quiz_check.question;
  if not private.quiz_marks_as_you_go(quiz) or quiz_check.question is null or quiz_check.question < 0
     or q is null or quiz_check.choice is null or quiz_check.choice < 0
     or quiz_check.choice >= jsonb_array_length(q -> 'options') then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  insert into private.quiz_attempts as a (student_id, quiz_id, picks)
  values (me, quiz_check.quiz_id, jsonb_build_object(quiz_check.question::text, quiz_check.choice))
  on conflict on constraint quiz_attempts_pkey do update
    set picks = case when a.finished_at is null then excluded.picks || a.picks else a.picks end
  returning a.picks into saved;
  return private.answer_key(q) || jsonb_build_object('pick', saved -> quiz_check.question::text);
end $$;

-- Marks and records the whole quiz, then opens its answers. Only the first finish is recorded.
create function public.quiz_submit(quiz_id text, answers jsonb default '{}'::jsonb)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
  quiz jsonb := private.open_quiz_for_me(quiz_submit.quiz_id);
  attempt private.quiz_attempts;
  chosen jsonb;
  question_count integer := jsonb_array_length(quiz -> 'questions');
  right_count integer;
begin
  insert into private.quiz_attempts (student_id, quiz_id) values (me, quiz_submit.quiz_id)
  on conflict do nothing;
  select * into attempt from private.quiz_attempts a
  where a.student_id = me and a.quiz_id = quiz_submit.quiz_id
  for update;

  if attempt.finished_at is null then
    if question_count = 0 then
      raise exception 'not allowed' using errcode = '42501';
    end if;
    if private.quiz_marks_as_you_go(quiz) then
      -- Each choice was recorded before its answer was shown, so those are the ones that count
      chosen := attempt.picks;
      if exists (select 1 from generate_series(0, question_count - 1) i where not chosen ? i::text) then
        raise exception 'unfinished' using errcode = 'P0001';
      end if;
    else
      select coalesce(jsonb_object_agg(i::text, quiz_submit.answers -> i::text), '{}'::jsonb) into chosen
      from generate_series(0, question_count - 1) i
      where quiz_submit.answers ->> i::text ~ '^[0-9]$';
    end if;
    select count(*) into right_count
    from generate_series(0, question_count - 1) i
    where chosen ->> i::text = quiz -> 'questions' -> i ->> 'correctIndex';
    update private.quiz_attempts a
    set picks = chosen, correct = right_count, total = question_count, finished_at = now()
    where a.student_id = me and a.quiz_id = quiz_submit.quiz_id
    returning * into attempt;
  end if;

  return jsonb_build_object(
    'correct', attempt.correct,
    'total', attempt.total,
    'picks', attempt.picks,
    'key', (select jsonb_agg(private.answer_key(q) order by n)
            from jsonb_array_elements(quiz -> 'questions') with ordinality as t(q, n))
  );
end $$;

-- A student's copy of an open quiz: answers only for the questions they have already been marked on
create function private.quiz_for_student(quiz jsonb, picks jsonb, finished boolean)
returns jsonb
language sql
immutable
set search_path = ''
as $$
  select case when coalesce(finished, false) or jsonb_typeof(quiz -> 'questions') is distinct from 'array' then quiz
  else quiz || jsonb_build_object(
    'answersHidden', true,
    'myPicks', coalesce(picks, '{}'::jsonb),
    'questions', (
      select coalesce(jsonb_agg(
        case when coalesce(picks, '{}'::jsonb) ? (n - 1)::text then q
        else q - 'correctIndex' - 'explanation' - 'keywords' end order by n), '[]'::jsonb)
      from jsonb_array_elements(quiz -> 'questions') with ordinality as t(q, n)
    )
  ) end;
$$;

-- As in 20261228_lms_student_content.sql, plus the hidden answers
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

  access_mode := full_content -> 'fullQuizAccessMap' ->> me::text;
  can_take_full := private.can_take_full_quiz(me, full_content);

  select coalesce(jsonb_agg(
    case
      when c ->> 'type' is distinct from 'quiz' then c
      when private.quiz_is_open(c, can_take_full) then private.quiz_for_student(c, a.picks, a.finished_at is not null)
      else (c - 'questions') || '{"needsAccess": true}'
    end order by position), '[]')
  into visible_contents
  from jsonb_array_elements(full_content -> 'contents') with ordinality as t(c, position)
  left join private.quiz_attempts a on a.student_id = me and a.quiz_id = c ->> 'id'
  where c ->> 'published' is distinct from 'false';

  select coalesce(jsonb_agg(c order by position), '[]')
  into visible_cards
  from jsonb_array_elements(full_content -> 'flashcards') with ordinality as t(c, position)
  where c ->> 'published' is distinct from 'false';

  return full_content || jsonb_build_object(
    'contents', visible_contents,
    'flashcards', visible_cards,
    'canTakeFullQuiz', can_take_full,
    'fullQuizAccessMap',
      case when access_mode is null then '{}'::jsonb else jsonb_build_object(me::text, access_mode) end
  );
end $$;

revoke execute on function private.can_take_full_quiz(uuid, jsonb), private.quiz_is_open(jsonb, boolean),
  private.open_quiz_for_me(text), private.quiz_marks_as_you_go(jsonb), private.answer_key(jsonb),
  private.quiz_for_student(jsonb, jsonb, boolean) from public;
revoke execute on function public.quiz_check(text, integer, integer), public.quiz_submit(text, jsonb) from public, anon;
grant execute on function public.quiz_check(text, integer, integer), public.quiz_submit(text, jsonb) to authenticated;
