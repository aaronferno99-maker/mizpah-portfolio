import { PractisePrompt } from './FlashcardPractice';
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Check, ChevronRight, RotateCcw, X } from 'lucide-react';
import { titleText } from './itemTitle';
import { playBuzz, playDing } from './soundEffects';
import { RETAKE_NOTE, firstUnanswered, useQuizMarking } from './quizMarking';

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

function Title({ label = '20-Mark Quiz' }) {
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

function parseInlineLists(prompt = '', listI = [], listII = []) {
  if (listI?.length || listII?.length) {
    return { cleanPrompt: prompt, itemsI: listI || [], itemsII: listII || [] };
  }
  const m = String(prompt).match(/([\s\S]*?)\bList\s*I\s*:\s*([\s\S]*?)\s*\bList\s*II\s*:\s*([\s\S]*)/i);
  if (!m) return { cleanPrompt: prompt, itemsI: [], itemsII: [] };
  const split = (s) => s.split(/\s*·\s*|\s*;\s*|\n+/).map((x) => x.trim()).filter(Boolean);
  return { cleanPrompt: m[1].trim() || 'Match List I with List II:', itemsI: split(m[2]), itemsII: split(m[3]) };
}

/** Extra lines some UGC NET formats carry (assertion/reason, statements, lists). */
function ExtraLines({ q, matchData }) {
  const lines = [];
  if (q.assertion) lines.push(`Assertion (A): ${q.assertion}`);
  if (q.reason) lines.push(`Reason (R): ${q.reason}`);
  if (q.statement1) lines.push(`Statement I: ${q.statement1}`);
  if (q.statement2) lines.push(`Statement II: ${q.statement2}`);
  if (q.sequenceItems?.length) lines.push(q.sequenceItems.join('  ·  '));

  const itemsI = matchData?.itemsI || q.listI || [];
  const itemsII = matchData?.itemsII || q.listII || [];
  const hasMatch = itemsI.length > 0 || itemsII.length > 0;
  const maxRows = Math.max(itemsI.length, itemsII.length);

  if (!lines.length && !hasMatch) return null;
  return (
    <div className="mt-2.5 space-y-2.5">
      {lines.length > 0 && (
        <ul className="dq-extra">
          {lines.map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
      )}
      {hasMatch && (
        <div className="dq-match-grid" role="table" aria-label="Match List I with List II">
          <div className="dq-match-head" role="row">
            <span role="columnheader">List I</span>
            <span role="columnheader" className="dq-match-right-col">List II</span>
          </div>
          {Array.from({ length: maxRows }).map((_, idx) => (
            <div key={idx} className="dq-match-row" role="row">
              <span role="cell">{itemsI[idx] || ''}</span>
              <span role="cell" className="dq-match-right-col">{itemsII[idx] || ''}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function QuestionScreen({ q, index, total, picked, busy, onPick }) {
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
        {(() => {
          const matchData = parseInlineLists(q.prompt, q.listI, q.listII);
          return (
            <>
              <motion.p
                className="dq-question"
                initial={from({ opacity: 0 })}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.5, delay: 0.35 }}
              >
                {matchData.cleanPrompt}
              </motion.p>
              <ExtraLines q={q} matchData={matchData} />
            </>
          );
        })()}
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
                disabled={answered || busy}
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

function ResultScreen({ questions, answers, isRetake, onRetake, onClose, practice }) {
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
        {isRetake && <p className="dq-qnum">{RETAKE_NOTE}</p>}
      </motion.div>

      <PractisePrompt practice={practice} variant="chalk" />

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
export function DailyQuizModal({ item, previousResult, isInstructor, onClose, onCompleteItem, practice }) {
  const dialogRef = useRef(null);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [done, setDone] = useState(false);
  const [isRetake, setIsRetake] = useState(false);
  const { questions, mark, submit, busy, error } = useQuizMarking(item);

  useEffect(() => {
    setIndex(firstUnanswered(item));
    setAnswers(previousResult?.answers || item?.myPicks || {});
    setDone(Boolean(previousResult));
    setIsRetake(false);
  }, [item, previousResult]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (item && !dialog.open) dialog.showModal();
    else if (!item && dialog.open) dialog.close();
  }, [item]);

  if (!item) return <dialog ref={dialogRef} className="clay-dialog clay-dialog-full dq-dialog" />;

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

  const pick = async (i) => {
    const marked = await mark(index, i);
    if (!marked?.isOpen()) return;
    setAnswers((a) => ({ ...a, [index]: marked.pick }));
    if (marked.isCorrect) playDing();
    else playBuzz();
  };

  const next = async () => {
    if (index < questions.length - 1) {
      setIndex(index + 1);
      return;
    }
    const result = await submit(answers);
    if (!result) return;
    if (result.isOpen()) {
      setAnswers(result.answers);
      setIsRetake(result.isRetake);
      setDone(true);
    }
    if (!result.isRetake) onCompleteItem?.(item, result.pct, result.answers);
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
        <button type="button" onClick={onClose} className="dq-close" aria-label="Close quiz">
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
        <div className="dq-card">
          <Doodles />
          <Title />
          <p className="dq-sub">{titleText(item.title)}</p>
          {questions.length > 0 && !done && (
            <div className="dq-progress" aria-hidden="true">
              <span style={{ width: `${((index + (picked != null ? 1 : 0)) / questions.length) * 100}%` }} />
            </div>
          )}

          {!questions.length ? (
            <p className="dq-question">This quiz has no questions yet.</p>
          ) : done ? (
            <div className="dq-body">
            <ResultScreen
              questions={questions}
              answers={answers}
              isRetake={isRetake && !isInstructor}
              onRetake={() => {
                setAnswers({});
                setIndex(0);
                setDone(false);
              }}
              onClose={onClose}
              practice={practice}
            />
            </div>
          ) : (
            <>
              <div className="dq-body">
                <AnimatePresence mode="wait">
                  <motion.div key={index} exit={{ opacity: 0, x: -40, transition: { duration: 0.2 } }}>
                    <QuestionScreen q={q} index={index} total={questions.length} picked={picked} busy={busy} onPick={pick} />
                  </motion.div>
                </AnimatePresence>
              </div>
              {error && <p role="alert" className="dq-explain-text mt-3 text-center">{error}</p>}
              <div className="dq-actions">
                <button type="button" onClick={() => setIndex(Math.max(0, index - 1))} disabled={index === 0} className="dq-btn">
                  Back
                </button>
                <button type="button" onClick={next} disabled={picked == null || busy} className="dq-btn dq-btn-main">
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

export function isDailyQuiz(item) {
  return item?.type === 'quiz' && item.daily === true;
}
