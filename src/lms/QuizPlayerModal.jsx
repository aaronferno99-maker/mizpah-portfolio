import { PractisePrompt } from './FlashcardPractice';
import { useEffect, useRef, useState } from 'react';
import {
  Award,
  CalendarClock,
  CheckCircle2,
  Clock,
  ExternalLink,
  ListOrdered,
  Lock,
  Sparkles,
  Video,
  X,
  XCircle,
} from 'lucide-react';
import { titleText } from './itemTitle';
import { extractYouTubeEmbedUrl } from './lmsData';
import { playSuccessChord, playTone } from './soundEffects';
import { RETAKE_NOTE, useQuizMarking } from './quizMarking';
import { safeUrl } from '../utils/imageUpload';

function formatSeconds(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function QuestionStructuredBody({ q }) {
  const type = q.questionType || 'Direct';

  return (
    <div className="mt-3 space-y-2.5">
      {type === 'Assertion & Reason' && (q.assertion || q.reason) && (
        <div className="grid gap-2 rounded-xl bg-violet-50/90 p-3 text-sm text-indigo-950 border border-violet-100">
          {q.assertion && (
            <p>
              <span className="font-extrabold text-violet-900">Assertion (A): </span>
              {q.assertion}
            </p>
          )}
          {q.reason && (
            <p>
              <span className="font-extrabold text-violet-900">Reason (R): </span>
              {q.reason}
            </p>
          )}
        </div>
      )}

      {type === 'Statement Type' && (q.statement1 || q.statement2) && (
        <div className="grid gap-2 rounded-xl bg-sky-50/90 p-3 text-sm text-indigo-950 border border-sky-100">
          {q.statement1 && (
            <p>
              <span className="font-extrabold text-sky-900">Statement I: </span>
              {q.statement1}
            </p>
          )}
          {q.statement2 && (
            <p>
              <span className="font-extrabold text-sky-900">Statement II: </span>
              {q.statement2}
            </p>
          )}
        </div>
      )}

      {type === 'Match the Following' && (q.listI?.length > 0 || q.listII?.length > 0) && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/90 p-3 text-sm text-indigo-950">
          <div className="grid grid-cols-2 gap-3 border-b border-amber-200/80 pb-1.5 text-xs font-extrabold uppercase tracking-wider text-amber-900">
            <span>List I</span>
            <span className="border-s border-amber-200/80 ps-3">List II</span>
          </div>
          <div className="mt-1.5 divide-y divide-amber-200/60">
            {Array.from({ length: Math.max((q.listI || []).length, (q.listII || []).length) }).map((_, idx) => (
              <div key={idx} className="grid grid-cols-2 gap-3 py-1.5 font-medium">
                <div>{q.listI?.[idx] || ''}</div>
                <div className="border-s border-amber-200/80 ps-3">{q.listII?.[idx] || ''}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {(type === 'Chronological Order' || type === 'Ascending / Descending Order') &&
        q.sequenceItems?.length > 0 && (
          <div className="rounded-xl bg-violet-50/80 p-3 text-sm text-indigo-950 border border-violet-100">
            {q.orderDirection && (
              <p className="mb-1.5 flex items-center gap-1 font-extrabold uppercase tracking-wider text-violet-800">
                <ListOrdered className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{q.orderDirection}</span>
              </p>
            )}
            <ul className="space-y-1 font-medium" role="list">
              {q.sequenceItems.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        )}
    </div>
  );
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

function formatClock(sec) {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return [h, m, s].map((n) => String(n).padStart(2, '0')).join(':');
}

/** One question in its own box. After submitting, its explanation sits right under it. */
function QuestionCard({ q, qIdx, chosen, reviewMode, onChoose }) {
  const isCorrect = chosen === q.correctIndex;
  const unanswered = chosen === undefined || chosen === null;
  const headingId = `quiz-q-${qIdx}-title`;
  const tone = !reviewMode
    ? 'border-violet-100 bg-white'
    : isCorrect
    ? 'border-emerald-300 bg-white'
    : 'border-rose-300 bg-white';

  return (
    <article className={`rounded-2xl border p-5 shadow-sm sm:p-6 ${tone}`} aria-labelledby={headingId}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="rounded-full bg-violet-100 px-2.5 py-0.5 text-[11px] font-extrabold text-violet-800">
          Question {qIdx + 1} • {q.questionType || 'Direct'}
        </span>
        {reviewMode && (
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-extrabold ${
              isCorrect
                ? 'bg-emerald-100 text-emerald-800'
                : unanswered
                ? 'bg-slate-100 text-slate-700'
                : 'bg-rose-100 text-rose-800'
            }`}
          >
            {isCorrect ? (
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {isCorrect ? 'Correct' : unanswered ? 'Not answered' : 'Incorrect'}
          </span>
        )}
      </div>

      <h3 id={headingId} className="mt-3 text-base font-bold leading-relaxed text-indigo-950">
        {q.prompt}
      </h3>

      <QuestionStructuredBody q={q} />

      <div role="radiogroup" aria-labelledby={headingId} className="mt-4 grid gap-2">
        {q.options.map((opt, optIdx) => {
          const isRightOption = optIdx === q.correctIndex;
          const isPicked = chosen === optIdx;
          const optTone =
            reviewMode && isRightOption
              ? 'border-emerald-300 bg-emerald-50 text-emerald-950'
              : reviewMode && isPicked
              ? 'border-rose-300 bg-rose-50 text-rose-950'
              : isPicked
              ? 'border-violet-400 bg-violet-50 text-indigo-950'
              : 'border-slate-200 bg-white text-slate-800 hover:border-violet-300 hover:bg-violet-50/60';
          return (
            <label
              key={optIdx}
              className={`grid grid-cols-[1.25rem_1.75rem_minmax(0,1fr)_1.25rem] items-start gap-x-2 rounded-xl border px-3.5 py-3 text-sm leading-relaxed ${optTone} ${
                reviewMode ? '' : 'cursor-pointer'
              }`}
            >
              <input
                type="radio"
                name={`quiz-q-${qIdx}`}
                disabled={reviewMode}
                checked={isPicked}
                onChange={() => onChoose(optIdx)}
                className="quiz-radio mt-0.5"
              />
              <span className="font-extrabold">{OPTION_LETTERS[optIdx]})</span>
              <span>{opt}</span>
              <span className="mt-0.5">
                {reviewMode && isRightOption && (
                  <CheckCircle2 className="h-4 w-4 text-emerald-700" aria-label="Correct answer" />
                )}
                {reviewMode && isPicked && !isRightOption && (
                  <XCircle className="h-4 w-4 text-rose-700" aria-label="Your answer" />
                )}
              </span>
            </label>
          );
        })}
      </div>

      {reviewMode && (
        <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-indigo-950">
          <p className="flex items-center gap-1.5 font-extrabold text-amber-900">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            Explanation
            <span className="ms-auto rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-extrabold text-emerald-800">
              Answer: {OPTION_LETTERS[q.correctIndex || 0]}) {q.options[q.correctIndex] || ''}
            </span>
          </p>
          <p className="mt-2 leading-relaxed text-slate-800">
            {q.explanation || 'Review the primary work, theorist and publication year.'}
          </p>
          {q.keywords?.length > 0 && (
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {q.keywords.map((kw) => (
                <span key={kw} className="rounded-full bg-white px-2 py-0.5 text-[11px] font-bold text-violet-900">
                  {kw}
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </article>
  );
}

function statusOf(idx, { answers, visited, marked }) {
  const answered = answers[idx] !== undefined && answers[idx] !== null;
  if (marked.has(idx)) return answered ? 'answered-marked' : 'marked';
  if (answered) return 'answered';
  if (visited.has(idx)) return 'not-answered';
  return 'not-visited';
}

/** A computer-based test screen laid out like the UGC NET exam. */
function ExamLayout({ item, questions, answers, setAnswers, secondsLeft, candidate, onSubmit, onExit }) {
  const [current, setCurrent] = useState(0);
  const [visited, setVisited] = useState(() => new Set([0]));
  const [marked, setMarked] = useState(() => new Set());
  const [draft, setDraft] = useState(answers[0]);

  const goTo = (idx) => {
    const next = Math.max(0, Math.min(questions.length - 1, idx));
    setCurrent(next);
    setDraft(answers[next]);
    setVisited((prev) => new Set(prev).add(next));
  };

  const save = () => {
    if (draft === undefined || draft === null) return;
    setAnswers((prev) => ({ ...prev, [current]: draft }));
  };
  const setMark = (on) =>
    setMarked((prev) => {
      const next = new Set(prev);
      if (on) next.add(current);
      else next.delete(current);
      return next;
    });

  const q = questions[current];
  const state = { answers, visited, marked };
  const counts = questions.reduce((acc, _, idx) => {
    const s = statusOf(idx, state);
    acc[s] = (acc[s] || 0) + 1;
    return acc;
  }, {});

  const handleSubmit = () => {
    const answeredCount = Object.keys(answers).length;
    const ok = window.confirm(
      `You have answered ${answeredCount} of ${questions.length} questions. Submit the test now?`
    );
    if (ok) onSubmit();
  };

  return (
    <div className="exam-shell">
      <div className="exam-head">
        <img
          src={candidate?.photo || './lms-student-placeholder.svg'}
          alt={candidate?.photo ? `Photo of ${candidate?.name}` : 'No photo uploaded'}
          className="exam-photo"
        />
        <dl className="exam-meta">
          <dt>Candidate Name :</dt>
          <dd>{candidate?.name || 'Student'}</dd>
          <dt>Exam Name :</dt>
          <dd>UGC-NET</dd>
          <dt>Subject Name :</dt>
          <dd>{item.paper === 'Paper 1' ? 'Paper 1 (General)' : 'Paper 2 (English)'}</dd>
          <dt>Remaining Time :</dt>
          <dd>
            <span className="exam-timer">{formatClock(secondsLeft)}</span>
          </dd>
        </dl>
        <div className="ms-auto flex items-center gap-2">
          <p className="hidden max-w-xs text-sm font-bold text-slate-700 md:block">{titleText(item.title)}</p>
          <button
            type="button"
            onClick={onExit}
            aria-label="Close test"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-slate-800 shadow-sm hover:bg-slate-100 cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="exam-body">
        <div>
          <div className="exam-question">
            <h2 className="border-b border-slate-300 pb-2 text-lg font-bold">Question {current + 1}:</h2>
            <p className="mt-3 text-[15px] leading-relaxed">{q.prompt}</p>
            <QuestionStructuredBody q={q} />
            <div role="radiogroup" aria-label={`Options for question ${current + 1}`} className="mt-4 grid gap-2.5">
              {q.options.map((opt, optIdx) => (
                <label key={optIdx} className="grid cursor-pointer grid-cols-[1.25rem_1.75rem_minmax(0,1fr)] items-start gap-x-2 text-[15px] leading-relaxed">
                  <input
                    type="radio"
                    name={`exam-q-${current}`}
                    checked={draft === optIdx}
                    onChange={() => setDraft(optIdx)}
                    className="quiz-radio mt-0.5"
                  />
                  <span className="font-semibold">{optIdx + 1})</span>
                  <span>{opt}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="exam-actions">
            <button type="button" className="exam-btn green" onClick={() => { save(); setMark(false); goTo(current + 1); }}>
              Save &amp; Next
            </button>
            <button
              type="button"
              className="exam-btn white"
              onClick={() => {
                setDraft(undefined);
                setAnswers((prev) => {
                  const next = { ...prev };
                  delete next[current];
                  return next;
                });
              }}
            >
              Clear
            </button>
            <button type="button" className="exam-btn orange" onClick={() => { save(); setMark(true); goTo(current + 1); }}>
              Save &amp; Mark for Review
            </button>
            <button type="button" className="exam-btn blue" onClick={() => { save(); setMark(true); goTo(current + 1); }}>
              Mark for Review &amp; Next
            </button>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3">
            <div className="flex gap-2">
              <button type="button" className="exam-btn white" onClick={() => goTo(current - 1)} disabled={current === 0}>
                &lt;&lt; Back
              </button>
              <button type="button" className="exam-btn white" onClick={() => goTo(current + 1)} disabled={current === questions.length - 1}>
                Next &gt;&gt;
              </button>
            </div>
            <button type="button" className="exam-btn green" onClick={handleSubmit}>
              Submit
            </button>
          </div>
        </div>

        <aside aria-label="Question palette">
          <div className="exam-legend">
            <span><i className="exam-chip" aria-hidden="true">{counts['not-visited'] || 0}</i> Not Visited</span>
            <span><i className="exam-chip not-answered" aria-hidden="true">{counts['not-answered'] || 0}</i> Not Answered</span>
            <span><i className="exam-chip answered" aria-hidden="true">{counts.answered || 0}</i> Answered</span>
            <span><i className="exam-chip marked" aria-hidden="true">{counts.marked || 0}</i> Marked for Review</span>
            <span className="col-span-2"><i className="exam-chip answered-marked" aria-hidden="true">{counts['answered-marked'] || 0}</i> Answered &amp; Marked for Review (will be considered for evaluation)</span>
          </div>
          <div className="exam-palette">
            {questions.map((_, idx) => {
              const s = statusOf(idx, state);
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => goTo(idx)}
                  aria-label={`Question ${idx + 1}, ${s.replace('-', ' ')}`}
                  aria-current={idx === current ? 'step' : undefined}
                  className={`exam-chip ${s === 'not-visited' ? '' : s} ${idx === current ? 'current' : ''}`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
        </aside>
      </div>
    </div>
  );
}

export default function QuizPlayerModal({
  item,
  previousResult,
  isInstructor,
  candidate,
  onClose,
  onCompleteItem,
  practice,
}) {
  const dialogRef = useRef(null);
  const topRef = useRef(null);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [layout, setLayout] = useState(null); // null until chosen: 'standard' | 'exam'
  const [secondsLeft, setSecondsLeft] = useState(0);
  const { questions, submit, busy, error } = useQuizMarking(item);

  const isScheduledFuture =
    !isInstructor && item?.releaseAt && new Date(item.releaseAt).getTime() > Date.now();
  const isBlocked = !isInstructor && (item?.isLocked || isScheduledFuture || item?.needsAccess);
  const reviewMode = Boolean(result);
  const studentLayout = item?.examLayout === false ? 'standard' : 'exam';
  const blockCopy = isInstructor
    ? {}
    : {
        onCopy: (e) => e.preventDefault(),
        onCut: (e) => e.preventDefault(),
        onContextMenu: (e) => e.preventDefault(),
        onDragStart: (e) => e.preventDefault(),
      };
  const running = item?.type === 'quiz' && !result && !isBlocked && layout !== null;

  useEffect(() => {
    setAnswers(previousResult?.answers || {});
    setResult(previousResult || null);
    setLayout(previousResult ? 'standard' : null);
    if (item?.type === 'quiz') {
      setSecondsLeft((item.timerMinutes || 10) * 60);
    }
  }, [item, previousResult]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (item && !dialog.open) dialog.showModal();
    else if (!item && dialog.open) dialog.close();
  }, [item]);

  const answersRef = useRef(answers);
  answersRef.current = answers;

  const finish = async (timedOut = false) => {
    const marked = await submit(answersRef.current);
    if (!marked) return;
    const { isOpen, ...score } = marked;
    if (!score.isRetake) onCompleteItem(item, score.pct, score.answers);
    if (!isOpen()) return;
    if (!timedOut) playSuccessChord();
    setAnswers(score.answers);
    setResult({ ...score, timedOut });
    setLayout('standard');
    setTimeout(() => topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
  };
  const finishRef = useRef(finish);
  finishRef.current = finish;

  useEffect(() => {
    if (!running) return undefined;
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(id);
          setTimeout(() => finishRef.current(true), 0);
          return 0;
        }
        if (prev === 61) playTone({ freq: 640, duration: 0.12 });
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running]);

  if (!item) {
    return <dialog ref={dialogRef} className="clay-dialog clay-dialog-full" />;
  }

  const embedUrl = item.type === 'video' ? extractYouTubeEmbedUrl(item.videoUrl) : null;
  const answeredCount = Object.keys(answers).length;

  const handleRetake = (nextLayout) => {
    setAnswers({});
    setResult(null);
    setLayout(nextLayout);
    setSecondsLeft((item.timerMinutes || 10) * 60);
  };

  const examMode = item.type === 'quiz' && !isBlocked && !result && layout === 'exam';

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="player-dialog-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className={`clay-dialog clay-dialog-full ${isInstructor ? '' : 'no-copy'}`}
      {...blockCopy}
    >
      {error && !result && (
        <p role="alert" className="sticky top-0 z-20 bg-rose-100 px-4 py-3 text-center text-sm font-bold text-rose-900">
          {error}
        </p>
      )}
      {examMode ? (
        <ExamLayout
          item={item}
          questions={questions}
          answers={answers}
          setAnswers={setAnswers}
          secondsLeft={secondsLeft}
          candidate={candidate}
          onSubmit={() => finish(false)}
          onExit={onClose}
        />
      ) : (
      <div ref={topRef} className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-8 sm:py-8">
        <div className="sticky top-0 z-10 -mx-4 flex items-start justify-between gap-4 bg-[#fdf9f6]/95 px-4 pb-4 pt-1 backdrop-blur sm:-mx-8 sm:px-8">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-block rounded-full bg-violet-100 px-3 py-0.5 text-xs font-extrabold uppercase tracking-wider text-violet-800">
                {item.paper || 'Paper 2'} • {item.type}
              </span>
              {(item.subtopic || item.subject) && (
                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-900">
                  {item.subtopic || item.subject}
                </span>
              )}
            </div>
            <h2 id="player-dialog-title" className="lms-name mt-2 text-2xl text-indigo-950">
              {titleText(item.title)}
            </h2>
            {item.description && <p className="mt-1 text-sm text-slate-600">{item.description}</p>}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {running && (
              <div
                aria-live="off"
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 font-mono text-sm font-extrabold shadow-sm ${
                  secondsLeft <= 60 ? 'bg-rose-100 text-rose-800' : 'bg-violet-100 text-violet-900'
                }`}
              >
                <Clock className="h-4 w-4" aria-hidden="true" />
                <span>{formatSeconds(secondsLeft)}</span>
              </div>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close viewer"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-indigo-950 shadow-sm hover:bg-violet-100 cursor-pointer"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Scheduled / Locked Quiz Gate */}
        {item.type === 'quiz' && isBlocked && (
          <div className="clay-card-peach mt-6 p-6 text-center space-y-3">
            <Lock className="mx-auto h-10 w-10 text-rose-700" aria-hidden="true" />
            <h3 className="text-lg font-extrabold text-indigo-950">
              {item.isLocked
                ? 'Quiz Temporarily Locked by Professor'
                : isScheduledFuture
                  ? 'Quiz Scheduled for Upcoming Release'
                  : 'This quiz is not open to you yet'}
            </h3>
            {isScheduledFuture && (
              <p className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-1.5 text-xs font-bold text-rose-800 shadow-sm">
                <CalendarClock className="h-4 w-4" aria-hidden="true" />
                Releases on {new Date(item.releaseAt).toLocaleString()}
              </p>
            )}
            <p className="text-xs text-slate-700">
              {item.isLocked || isScheduledFuture
                ? 'Use Flashcards & Flipbooks to revise keywords before the test opens.'
                : 'Finish a Weekly Quiz first, or ask your professor to open it for you.'}
            </p>
          </div>
        )}

        {/* Students start the layout the professor chose for this quiz */}
        {item.type === 'quiz' && !isBlocked && !result && layout === null && !isInstructor && (
          <section aria-labelledby="start-heading" className="mt-6 rounded-2xl border border-violet-100 bg-white p-6 text-center shadow-sm">
            <h3 id="start-heading" className="text-lg font-extrabold text-indigo-950">Ready to begin?</h3>
            <p className="mt-1 text-sm text-slate-600">
              {questions.length} questions • {item.timerMinutes || 10} minutes •{' '}
              {studentLayout === 'exam' ? 'UGC NET exam layout' : 'All questions on one page'}. The timer starts when you press Start.
            </p>
            <button
              type="button"
              onClick={() => setLayout(studentLayout)}
              className="clay-pill-purple mt-4 inline-flex h-11 items-center px-8 text-sm font-extrabold cursor-pointer"
            >
              Start test
            </button>
          </section>
        )}

        {/* The professor can preview either layout */}
        {item.type === 'quiz' && !isBlocked && !result && layout === null && isInstructor && (
          <section aria-labelledby="layout-heading" className="mt-6">
            <h3 id="layout-heading" className="text-lg font-extrabold text-indigo-950">
              Preview this test
            </h3>
            <p className="mt-1 text-sm text-slate-600">
              {questions.length} questions • {item.timerMinutes || 10} minutes. The timer starts when you pick a layout.
            </p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setLayout('exam')}
                className="rounded-2xl border-2 border-sky-300 bg-white p-5 text-start shadow-sm hover:border-sky-500 cursor-pointer"
              >
                <span className="rounded-full bg-sky-100 px-2.5 py-0.5 text-[11px] font-extrabold text-sky-800">Recommended for practice</span>
                <span className="mt-3 block text-base font-extrabold text-indigo-950">UGC NET exam layout</span>
                <span className="mt-1 block text-sm text-slate-600">
                  One question at a time with Save &amp; Next, Mark for Review, a question palette and your photo, like the real computer-based test.
                </span>
              </button>
              <button
                type="button"
                onClick={() => setLayout('standard')}
                className="rounded-2xl border-2 border-violet-200 bg-white p-5 text-start shadow-sm hover:border-violet-500 cursor-pointer"
              >
                <span className="rounded-full bg-violet-100 px-2.5 py-0.5 text-[11px] font-extrabold text-violet-800">Quick revision</span>
                <span className="mt-3 block text-base font-extrabold text-indigo-950">Simple layout</span>
                <span className="mt-1 block text-sm text-slate-600">
                  All questions on one scrolling page. Answer in any order and submit at the end.
                </span>
              </button>
            </div>
          </section>
        )}

        {/* Simple layout, and the review after submitting */}
        {item.type === 'quiz' && !isBlocked && layout === 'standard' && (
          <div className="mt-4">
            {result && (
              <div className="clay-card-lavender mb-6 p-5 text-center space-y-2.5">
                <Award className="mx-auto h-9 w-9 text-violet-700" aria-hidden="true" />
                <h3 className="text-xl font-extrabold text-indigo-950">
                  {result.timedOut ? 'Time up. ' : ''}Score: {result.pct}% ({result.correctCount} / {result.total})
                </h3>
                <p className="text-sm text-slate-700">
                  Each question below shows the right answer with its explanation underneath.
                </p>
                {result.isRetake && !isInstructor && <p className="text-sm font-bold text-indigo-950">{RETAKE_NOTE}</p>}
                <div className="flex flex-wrap justify-center gap-2 pt-1">
                  {isInstructor ? (
                  <>
                  <button
                    type="button"
                    onClick={() => handleRetake('exam')}
                    className="rounded-full bg-sky-700 px-4 py-2 text-xs font-extrabold text-white shadow-sm hover:bg-sky-800 cursor-pointer"
                  >
                    Retake in UGC NET exam layout
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRetake('standard')}
                    className="rounded-full bg-white px-4 py-2 text-xs font-extrabold text-violet-800 shadow-sm hover:bg-violet-50 cursor-pointer"
                  >
                    Retake in simple layout
                  </button>
                  </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleRetake(studentLayout)}
                      className="rounded-full bg-white px-4 py-2 text-xs font-extrabold text-violet-800 shadow-sm hover:bg-violet-50 cursor-pointer"
                    >
                      Retake test
                    </button>
                  )}
                </div>
                <div className="pt-2">
                  <PractisePrompt practice={practice} />
                </div>
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                finish(false);
              }}
              className="space-y-5"
            >
              {questions.map((q, qIdx) => (
                <QuestionCard
                  key={q.id || qIdx}
                  q={q}
                  qIdx={qIdx}
                  chosen={answers[qIdx]}
                  reviewMode={reviewMode}
                  onChoose={(optIdx) => setAnswers((prev) => ({ ...prev, [qIdx]: optIdx }))}
                />
              ))}

              {!reviewMode && (
                <div className="sticky bottom-0 -mx-4 flex flex-wrap items-center justify-end gap-3 bg-[#fdf9f6]/95 px-4 py-3 backdrop-blur sm:-mx-8 sm:px-8">
                  <span className="me-auto text-sm font-bold text-slate-600">
                    {answeredCount} of {questions.length} answered
                  </span>
                  <button
                    type="button"
                    onClick={onClose}
                    className="rounded-full bg-white px-5 py-2.5 text-sm font-bold text-slate-700 shadow-sm cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button type="submit" disabled={busy} className="clay-pill-purple px-6 py-2.5 text-sm font-extrabold cursor-pointer">
                    Submit test
                  </button>
                </div>
              )}
            </form>
          </div>
        )}

        {/* YouTube / Local Video Lecture Player */}
        {item.type === 'video' && (
          <div className="mt-6 space-y-4">
            {item.previewUrl ? (
              <video
                src={item.previewUrl}
                controls
                className="aspect-video w-full rounded-2xl bg-black shadow-lg"
              />
            ) : embedUrl ? (
              <iframe
                src={embedUrl}
                title={item.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="aspect-video w-full rounded-2xl border-0 shadow-lg"
              />
            ) : (
              <div className="clay-card-sky flex flex-col items-center gap-3 p-8 text-center">
                <Video className="h-10 w-10 text-blue-600" aria-hidden="true" />
                <p className="text-sm font-bold text-indigo-950">
                  YouTube Lecture ({item.duration})
                </p>
                {item.videoUrl && (
                  <a
                    href={safeUrl(item.videoUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="clay-pill-purple inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold no-underline"
                  >
                    <span>Open on YouTube</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                )}
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  onCompleteItem(item, null);
                  onClose();
                }}
                className="clay-pill-purple inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold cursor-pointer"
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                <span>Mark Lecture Completed</span>
              </button>
            </div>
          </div>
        )}
      </div>
      )}
    </dialog>
  );
}
