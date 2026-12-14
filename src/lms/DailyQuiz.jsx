import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Check, ChevronRight, Plus, RotateCcw, Trash2, X } from 'lucide-react';
import { playSuccessChord, playTone } from './soundEffects';
import { isPublished } from './syllabus';

const LETTERS = ['A', 'B', 'C', 'D', 'E'];
const POP = { type: 'spring', stiffness: 380, damping: 17 };

/** Chalk doodles drawn around the board, like the reference template. */
function Doodles() {
  const reduce = useReducedMotion();
  const pop = (delay, rotate = -30) =>
    reduce ? {} : { initial: { opacity: 0, scale: 0.3, rotate }, animate: { opacity: 0.85, scale: 1, rotate: 0 }, transition: { ...POP, delay } };
  const chalk = { fill: 'none', stroke: '#f4f1e8', strokeWidth: 2.4, strokeLinecap: 'round', strokeLinejoin: 'round' };
  return (
    <div className="dq-doodles" aria-hidden="true">
      <motion.svg className="dq-d dq-d-book" viewBox="0 0 48 40" {...pop(0.55)}>
        <path {...chalk} d="M4 8c7-3 13-3 20 2v26c-7-5-13-5-20-2zM44 8c-7-3-13-3-20 2v26c7-5 13-5 20-2z" />
      </motion.svg>
      <motion.svg className="dq-d dq-d-plane" viewBox="0 0 48 40" {...pop(0.65, 30)}>
        <path {...chalk} d="M4 20l38-14-10 30-9-11zM23 25l19-19" />
        <path {...chalk} strokeDasharray="2 5" d="M4 30c-2 4 2 8 8 6" />
      </motion.svg>
      <motion.svg className="dq-d dq-d-clip" viewBox="0 0 40 40" {...pop(0.75)}>
        <path {...chalk} d="M14 30l14-14a5 5 0 0 0-7-7L7 23a8 8 0 0 0 11 11l12-12" />
      </motion.svg>
      <motion.svg className="dq-d dq-d-mail" viewBox="0 0 44 34" {...pop(0.85, 20)}>
        <path {...chalk} d="M4 6h36v22H4zM4 6l18 13L40 6" />
      </motion.svg>
      <motion.svg className="dq-d dq-d-star" viewBox="0 0 48 48" {...pop(0.95, -60)}>
        <path {...chalk} d="M24 6l5 12 13 1-10 8 3 13-11-7-11 7 3-13-10-8 13-1z" />
        <path {...chalk} d="M8 6l3 4M40 6l-3 4M24 44v-3" />
      </motion.svg>
      <motion.svg className="dq-d dq-d-swirl" viewBox="0 0 40 48" {...pop(1.05, 40)}>
        <path {...chalk} d="M20 44c-10-2-14-14-6-20s18 2 12 10-16 2-14-8S24 6 34 6" />
      </motion.svg>
    </div>
  );
}

function Title({ label = 'Daily Quiz' }) {
  const reduce = useReducedMotion();
  const words = label.split(' ');
  return (
    <div className="dq-title">
      <h2 className="dq-title-text">
        {words.map((w, i) => (
          <motion.span
            key={w}
            className="block"
            initial={reduce ? false : { opacity: 0, y: -18, scale: 0.7 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ ...POP, delay: 0.25 + i * 0.18 }}
          >
            {w}
          </motion.span>
        ))}
      </h2>
      <motion.svg
        className="dq-bulb"
        viewBox="0 0 64 64"
        aria-hidden="true"
        initial={reduce ? false : { opacity: 0, scale: 0.2, rotate: -40 }}
        animate={{ opacity: 1, scale: 1, rotate: 0 }}
        transition={{ ...POP, delay: 0.6 }}
      >
        <g stroke="#f5c84c" strokeWidth="3.5" strokeLinecap="round">
          <path d="M32 4v8M12 12l6 6M52 12l-6 6M4 30h8M52 30h8" />
        </g>
        <path d="M32 18a13 13 0 0 0-8 23c2 2 3 4 3 7h10c0-3 1-5 3-7a13 13 0 0 0-8-23z" fill="#f5c84c" stroke="#f4f1e8" strokeWidth="2" />
        <path d="M27 52h10M28 57h8" stroke="#f4f1e8" strokeWidth="3" strokeLinecap="round" />
      </motion.svg>
    </div>
  );
}

/** Extra lines some UGC NET formats carry (assertion/reason, statements, lists). */
function ExtraLines({ q }) {
  const lines = [];
  if (q.assertion) lines.push(`Assertion (A): ${q.assertion}`);
  if (q.reason) lines.push(`Reason (R): ${q.reason}`);
  if (q.statement1) lines.push(`Statement I: ${q.statement1}`);
  if (q.statement2) lines.push(`Statement II: ${q.statement2}`);
  if (q.listI?.length) lines.push(`List I: ${q.listI.join('  ·  ')}`);
  if (q.listII?.length) lines.push(`List II: ${q.listII.join('  ·  ')}`);
  if (q.sequenceItems?.length) lines.push(q.sequenceItems.join('  ·  '));
  if (!lines.length) return null;
  return (
    <ul className="dq-extra">
      {lines.map((l) => (
        <li key={l}>{l}</li>
      ))}
    </ul>
  );
}

function QuestionScreen({ q, index, total, picked, onPick }) {
  const reduce = useReducedMotion();
  const answered = picked != null;
  const from = (v) => (reduce ? false : v);
  return (
    <div className="dq-screen">
      <motion.div
        className="dq-board"
        initial={from({ y: -160, rotate: -4, opacity: 0 })}
        animate={{ y: 0, rotate: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 220, damping: 16 }}
      >
        <p className="dq-qnum">
          Question {index + 1} / {total}
        </p>
        <motion.p
          className="dq-question"
          initial={from({ opacity: 0 })}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.35 }}
        >
          {q.prompt}
        </motion.p>
        <ExtraLines q={q} />
      </motion.div>

      <ul className="dq-options">
        {(q.options || []).map((opt, i) => {
          const right = i === q.correctIndex;
          const state = !answered ? '' : right ? 'is-right' : i === picked ? 'is-wrong' : 'is-dim';
          return (
            <motion.li
              key={`${index}-${i}`}
              initial={from({ opacity: 0, y: 30 })}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...POP, delay: 0.5 + i * 0.1 }}
            >
              <motion.button
                type="button"
                className={`dq-option ${state}`}
                disabled={answered}
                onClick={() => onPick(i)}
                whileTap={answered ? undefined : { scale: 0.97 }}
                animate={state === 'is-wrong' && !reduce ? { x: [0, -7, 7, -4, 4, 0] } : { x: 0 }}
                transition={{ duration: 0.4 }}
              >
                <span>
                  {LETTERS[i]}. {opt}
                </span>
                {state === 'is-right' && <Check className="h-5 w-5 shrink-0" aria-label="Correct answer" />}
                {state === 'is-wrong' && <X className="h-5 w-5 shrink-0" aria-label="Your answer" />}
              </motion.button>
            </motion.li>
          );
        })}
      </ul>

      <AnimatePresence>
        {answered && (
          <motion.div
            className="dq-explain"
            role="status"
            initial={from({ opacity: 0, y: 16, rotate: -1.5 })}
            animate={{ opacity: 1, y: 0, rotate: -0.6 }}
            transition={POP}
          >
            <p className="dq-verdict">{picked === q.correctIndex ? 'Correct!' : `Answer: ${LETTERS[q.correctIndex]}. ${q.options[q.correctIndex]}`}</p>
            <p className="dq-explain-text">{q.explanation || 'No explanation added.'}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function ResultScreen({ questions, answers, onRetake, onClose }) {
  const reduce = useReducedMotion();
  const correct = questions.reduce((n, q, i) => (answers[i] === q.correctIndex ? n + 1 : n), 0);
  const pct = questions.length ? Math.round((correct / questions.length) * 100) : 0;
  return (
    <div className="dq-screen">
      <motion.div
        className="dq-board dq-score"
        initial={reduce ? false : { scale: 0.6, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={POP}
      >
        <p className="dq-qnum">Today&rsquo;s score</p>
        <p className="dq-score-num">
          {correct} / {questions.length}
        </p>
        <p className="dq-question">{pct >= 80 ? 'Brilliant work!' : pct >= 50 ? 'Good effort, keep going!' : 'Revise the explanations below and try again.'}</p>
      </motion.div>

      <ol className="dq-review">
        {questions.map((q, i) => {
          const ok = answers[i] === q.correctIndex;
          return (
            <li key={q.id || i} className={ok ? 'is-right' : 'is-wrong'}>
              <p className="dq-review-q">
                {i + 1}. {q.prompt}
              </p>
              <p className="dq-review-a">
                {ok ? 'You got it: ' : answers[i] == null ? 'Not answered. Answer: ' : `You chose ${LETTERS[answers[i]]}. Answer: `}
                {LETTERS[q.correctIndex]}. {q.options?.[q.correctIndex]}
              </p>
              <p className="dq-review-e">{q.explanation}</p>
            </li>
          );
        })}
      </ol>

      <div className="dq-actions">
        <button type="button" onClick={onRetake} className="dq-btn">
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Retake
        </button>
        <button type="button" onClick={onClose} className="dq-btn dq-btn-main">
          Done
        </button>
      </div>
    </div>
  );
}

/** The chalkboard "Daily Quiz": one question at a time, explanation after each answer. */
export function DailyQuizModal({ item, previousResult, isInstructor, onClose, onCompleteItem }) {
  const dialogRef = useRef(null);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [done, setDone] = useState(false);

  useEffect(() => {
    setIndex(0);
    setAnswers(previousResult?.answers || {});
    setDone(Boolean(previousResult));
  }, [item, previousResult]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (item && !dialog.open) dialog.showModal();
    else if (!item && dialog.open) dialog.close();
  }, [item]);

  if (!item) return <dialog ref={dialogRef} className="clay-dialog clay-dialog-full dq-dialog" />;

  const questions = item.questions || [];
  const q = questions[index];
  const picked = answers[index];
  const blockCopy = isInstructor
    ? {}
    : {
        onCopy: (e) => e.preventDefault(),
        onCut: (e) => e.preventDefault(),
        onContextMenu: (e) => e.preventDefault(),
        onDragStart: (e) => e.preventDefault(),
      };

  const pick = (i) => {
    setAnswers((a) => ({ ...a, [index]: i }));
    if (i === q.correctIndex) playSuccessChord();
    else playTone({ freq: 200, duration: 0.2, type: 'triangle' });
  };

  const next = () => {
    if (index < questions.length - 1) {
      setIndex(index + 1);
      return;
    }
    const correct = questions.reduce((n, qq, i) => (answers[i] === qq.correctIndex ? n + 1 : n), 0);
    const pct = questions.length ? Math.round((correct / questions.length) * 100) : 0;
    setDone(true);
    onCompleteItem?.(item, pct, answers);
  };

  return (
    <dialog
      ref={dialogRef}
      aria-label={item.title}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className={`clay-dialog clay-dialog-full dq-dialog ${isInstructor ? '' : 'no-copy'}`}
      {...blockCopy}
    >
      <div className="dq-shell">
        <button type="button" onClick={onClose} className="dq-close" aria-label="Close daily quiz">
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
        <div className="dq-card">
          <Doodles />
          <Title />
          <p className="dq-sub">{item.title}</p>
          {questions.length > 0 && !done && (
            <div className="dq-progress" aria-hidden="true">
              <span style={{ width: `${((index + (picked != null ? 1 : 0)) / questions.length) * 100}%` }} />
            </div>
          )}

          {!questions.length ? (
            <p className="dq-question">This quiz has no questions yet.</p>
          ) : done ? (
            <ResultScreen
              questions={questions}
              answers={answers}
              onRetake={() => {
                setAnswers({});
                setIndex(0);
                setDone(false);
              }}
              onClose={onClose}
            />
          ) : (
            <>
              <AnimatePresence mode="wait">
                <motion.div key={index} exit={{ opacity: 0, x: -40, transition: { duration: 0.2 } }}>
                  <QuestionScreen q={q} index={index} total={questions.length} picked={picked} onPick={pick} />
                </motion.div>
              </AnimatePresence>
              <div className="dq-actions">
                <button type="button" onClick={() => setIndex(Math.max(0, index - 1))} disabled={index === 0} className="dq-btn">
                  Back
                </button>
                <button type="button" onClick={next} disabled={picked == null} className="dq-btn dq-btn-main">
                  {index < questions.length - 1 ? 'Next question' : 'See my score'}
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </dialog>
  );
}

function dayOf(item) {
  const raw = item.publishedOn || item.releaseAt || Number(String(item.id).split('-').pop());
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function isDailyQuiz(item) {
  return item?.type === 'quiz' && item.daily === true;
}

/** The Daily Quiz strip at the top of the Quizzes page. */
export function DailyQuizPanel({ contents, isInstructor, currentStudent, onOpen, onAdd, onDelete }) {
  const now = Date.now();
  const dailies = contents
    .filter(isDailyQuiz)
    .filter((c) => isInstructor || (isPublished(c) && !c.isLocked && (!c.releaseAt || new Date(c.releaseAt).getTime() <= now)))
    .map((c) => ({ c, day: dayOf(c) }))
    .sort((a, b) => (b.day?.getTime() || 0) - (a.day?.getTime() || 0));

  if (!dailies.length && !isInstructor) return null;
  const [today, ...earlier] = dailies;
  const fmt = (d) => (d ? d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }) : '');
  const scoreOf = (c) => currentStudent?.quizResults?.[c.id];

  return (
    <section aria-labelledby="daily-quiz-heading" className="dq-panel">
      <div className="dq-panel-card">
        <div className="min-w-0 flex-1">
          <p id="daily-quiz-heading" className="dq-panel-kicker">Daily Quiz</p>
          {today ? (
            <>
              <p className="dq-panel-title">{today.c.title}</p>
              <p className="dq-panel-meta">
                {fmt(today.day)} · {(today.c.questions || []).length} questions with explanations
                {scoreOf(today.c) ? ` · Your score ${scoreOf(today.c).pct ?? scoreOf(today.c).score ?? ''}%` : ''}
              </p>
            </>
          ) : (
            <p className="dq-panel-meta">No daily quiz yet. Add one with {20} questions and an explanation for each.</p>
          )}
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {today && (
            <button type="button" onClick={() => onOpen(today.c)} className="dq-btn dq-btn-main">
              {scoreOf(today.c) ? 'Review' : isInstructor ? 'Preview' : 'Start today’s quiz'}
            </button>
          )}
          {isInstructor && (
            <button type="button" onClick={onAdd} className="dq-btn">
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add daily quiz
            </button>
          )}
          {isInstructor && today && (
            <button type="button" onClick={() => onDelete(today.c.id)} className="dq-icon-btn" aria-label={`Delete ${today.c.title}`}>
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
      {earlier.length > 0 && (
        <div className="dq-earlier">
          <span className="dq-earlier-label">Earlier:</span>
          {earlier.slice(0, 8).map(({ c, day }) => (
            <span key={c.id} className="dq-chip">
              <button type="button" onClick={() => onOpen(c)}>
                {fmt(day) || c.title}
                {scoreOf(c) ? ' ✓' : ''}
              </button>
              {isInstructor && (
                <button type="button" onClick={() => onDelete(c.id)} aria-label={`Delete ${c.title}`} className="dq-chip-x">
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              )}
            </span>
          ))}
        </div>
      )}
    </section>
  );
}
