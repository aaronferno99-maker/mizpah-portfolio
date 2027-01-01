-- The scores in student_progress are worked out here from private.quiz_attempts, whatever the
-- student's browser sends. The first finish of a quiz counts; retakes are practice.
-- From the browser only "completed" marks on lessons (videos, slides, flipbooks) are kept.
-- Works with the site version before and after this change.

create function private.set_server_scores()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  lessons jsonb;
  quizzes jsonb;
  quiz_ids jsonb;
  subjects jsonb;
  average integer;
  done integer;
begin
  with content as (
    select c from public.site_content s, jsonb_array_elements(s.data -> 'contents') c where s.key = 'lms'
  ), attempts as (
    select a.quiz_id, a.picks, a.correct, a.total, a.finished_at, q.c,
      round(100.0 * a.correct / a.total)::int as pct
    from private.quiz_attempts a
    left join lateral (select c from content where c ->> 'id' = a.quiz_id limit 1) q on true
    where a.student_id = new.student_id and a.finished_at is not null and a.correct is not null and a.total > 0
  ), by_subject as (
    select c ->> 'subject' as subject, round(avg(pct))::int as pct
    from attempts where coalesce(c ->> 'subject', '') <> '' group by 1
  )
  select
    (select coalesce(jsonb_agg(distinct c ->> 'id'), '[]') from content
      where c ->> 'type' is distinct from 'quiz' and jsonb_typeof(new.data -> 'completedIds') = 'array'
        and new.data -> 'completedIds' ? (c ->> 'id')),
    (select coalesce(jsonb_object_agg(quiz_id, jsonb_build_object(
      'pct', pct, 'score', pct, 'correctCount', correct, 'total', total, 'answers', picks,
      'title', c -> 'title', 'subject', c -> 'subject', 'daily', coalesce(c ->> 'daily', '') = 'true',
      'finishedAt', finished_at)), '{}') from attempts),
    (select coalesce(jsonb_agg(quiz_id), '[]') from attempts),
    (select coalesce(jsonb_object_agg(subject, pct), '{}') from by_subject),
    (select coalesce(round(avg(pct)), 0)::int from attempts)
  into lessons, quizzes, quiz_ids, subjects, average;

  -- Same steps as handleCompleteItem and computeLevelFromScore on the site
  done := least(100, 8 * (jsonb_array_length(lessons) + jsonb_array_length(quiz_ids)));
  new.data := jsonb_build_object(
    'completedIds', lessons || quiz_ids,
    'quizResults', quizzes,
    'subjectScores', subjects,
    'avgScore', average,
    'progress', done,
    'level', case when done >= 88 then 'Scholar' when done >= 72 then 'Proficient' when done >= 55 then 'Intermediate' else 'Beginner' end,
    'levelNumber', case when done >= 88 then 5 when done >= 72 then 4 when done >= 55 then 3 else 2 end,
    'hoursStudied', 0,
    'streakDays', 0
  );
  return new;
end $$;
revoke execute on function private.set_server_scores() from public;

create trigger set_server_scores before insert or update on public.student_progress
  for each row execute function private.set_server_scores();

-- A finished quiz reaches the professor even if the student's browser never saves it
create function private.save_finished_quiz()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.student_progress (student_id) values (new.student_id)
  on conflict (student_id) do update set updated_at = now();
  return null;
end $$;
revoke execute on function private.save_finished_quiz() from public;

create trigger save_finished_quiz after update on private.quiz_attempts
  for each row when (old.finished_at is null and new.finished_at is not null)
  execute function private.save_finished_quiz();

-- Bring the saved rows in line (updated_at stays as it was)
update public.student_progress set data = data;
