import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Check, ChevronRight, RotateCcw, Trophy, X } from 'lucide-react';
import { playBuzz, playDing, playSuccessChord } from './soundEffects';

const LETTERS = ['A.', 'B.', 'C.', 'D.', 'E.'];
const SPRING = { type: 'spring', stiffness: 360, damping: 20 };

export function isFiftyMarkQuiz(item) {
  return item?.type === 'quiz' && Number(item.quizMarks) === 50;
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

export default function FiftyMarkQuizModal({ item, previousResult, isInstructor, onClose, onCompleteItem }) {
  const dialogRef = useRef(null);
  const reduce = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [done, setDone] = useState(false);

  const questions = item?.questions || [];
  const q = questions[index];
  const picked = answers[index];

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (item && !dialog.open) dialog.showModal();
    else if (!item && dialog.open) dialog.close();
  }, [item]);

  useEffect(() => {
    setIndex(0);
    setAnswers({});
    setDone(false);
  }, [item?.id]);

  if (!item) {
    return <dialog ref={dialogRef} className="clay-dialog clay-dialog-full" />;
  }

  const handlePick = (optIdx) => {
    if (picked !== undefined) return;
    setAnswers((prev) => ({ ...prev, [index]: optIdx }));
    if (optIdx === q.correctIndex) {
      playDing();
    } else {
      playBuzz();
    }
  };

  const handleNext = () => {
    if (index < questions.length - 1) {
      setIndex((i) => i + 1);
      return;
    }
    const correctCount = questions.filter((qq, i) => answers[i] === qq.correctIndex).length;
    const pct = questions.length ? Math.round((correctCount / questions.length) * 100) : 0;
    setDone(true);
    playSuccessChord();
    if (!isInstructor && onCompleteItem) {
      onCompleteItem(item, pct, answers);
    }
  };

  const matchData = q ? parseInlineLists(q.prompt, q.listI, q.listII) : { cleanPrompt: '', itemsI: [], itemsII: [] };
  const maxMatchRows = Math.max(matchData.itemsI.length, matchData.itemsII.length);
  const correctCount = questions.filter((qq, i) => answers[i] === qq.correctIndex).length;
  const pctScore = questions.length ? Math.round((correctCount / questions.length) * 100) : 0;
  const marksEarned = questions.length ? Math.round((correctCount / questions.length) * 50) : 0;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="fifty-quiz-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className="clay-dialog clay-dialog-full"
    >
      <div
        className="relative min-h-full w-full overflow-hidden px-4 py-7 sm:px-8 flex flex-col items-center justify-center"
        style={{
          background:
            'radial-gradient(circle at 20% 20%, rgba(255,255,255,0.45) 0%, transparent 45%), radial-gradient(circle at 80% 75%, rgba(255,255,255,0.35) 0%, transparent 50%), linear-gradient(155deg, #e5c4f8 0%, #d4a6f2 50%, #e8ccf9 100%)',
        }}
      >
        {/* Animated Floating Question Mark Watermarks (matching video background) */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden select-none">
          {[
            { top: '6%', left: '8%', size: '14rem', rot: -18, dur: 9 },
            { top: '12%', right: '10%', size: '11rem', rot: 22, dur: 11 },
            { bottom: '10%', left: '12%', size: '12rem', rot: 14, dur: 10 },
            { bottom: '8%', right: '8%', size: '15rem', rot: -24, dur: 12 },
          ].map((wm, idx) => (
            <motion.span
              key={idx}
              animate={reduce ? undefined : { y: [0, -14, 0], rotate: [wm.rot, wm.rot + 6, wm.rot] }}
              transition={{ duration: wm.dur, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute font-black text-white/25"
              style={{
                top: wm.top,
                left: wm.left,
                right: wm.right,
                bottom: wm.bottom,
                fontSize: wm.size,
                lineHeight: 1,
              }}
            >
              ?
            </motion.span>
          ))}
        </div>

        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close 50-mark quiz"
          className="absolute right-5 top-5 z-20 flex h-10 w-10 items-center justify-center rounded-full bg-white/85 text-[#4e2758] shadow-md hover:bg-white cursor-pointer"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>

        {/* Main Card Stage */}
        <div className="relative z-10 w-full max-w-xl">
          {/* Top Brush-Stroke Ribbon Banner: Quiz Time! */}
          <motion.div
            initial={reduce ? false : { opacity: 0, y: -24, scale: 0.85 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={SPRING}
            className="mx-auto mb-6 flex flex-col items-center text-center"
          >
            <span className="mb-2 rounded-full bg-white/80 px-3.5 py-0.5 font-mono text-[11px] font-extrabold uppercase tracking-widest text-[#5d2f68] shadow-xs">
              50-Mark Quiz • {item.title}
            </span>
            <div
              className="inline-block -rotate-2 rounded-md bg-[#5e3168] px-8 py-2 shadow-lg"
              style={{ clipPath: 'polygon(1% 6%, 99% 0%, 98% 94%, 0% 100%)' }}
            >
              <h2 id="fifty-quiz-title" className="text-3xl font-black tracking-tight text-white sm:text-4xl">
                Quiz
              </h2>
            </div>
            <div
              className="-mt-1 inline-block -rotate-2 rounded-md bg-[#5e3168] px-6 py-1.5 shadow-lg"
              style={{ clipPath: 'polygon(0% 4%, 100% 0%, 98% 96%, 2% 100%)' }}
            >
              <span className="text-2xl font-black tracking-tight text-white sm:text-3xl">Time!</span>
            </div>
            {previousResult && !done && (
              <p className="mt-2 rounded-full bg-white/75 px-3 py-0.5 text-[11px] font-bold text-[#4e2758]">
                Previous best: {previousResult.pct}%
              </p>
            )}
          </motion.div>

          {!questions.length ? (
            <div className="rounded-3xl bg-white/85 p-8 text-center shadow-xl">
              <p className="text-base font-bold text-[#3f1d48]">This 50-mark quiz has no questions yet.</p>
            </div>
          ) : done ? (
            <motion.div
              initial={reduce ? false : { opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={SPRING}
              className="rounded-3xl bg-white/90 p-7 text-center shadow-2xl backdrop-blur-md space-y-5"
            >
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#5e3168] text-amber-300 shadow-lg">
                <Trophy className="h-8 w-8" aria-hidden="true" />
              </div>
              <div>
                <p className="font-mono text-xs font-extrabold uppercase tracking-wider text-[#6d3878]">
                  50-Mark Quiz Complete
                </p>
                <p className="mt-1 text-4xl font-black text-[#2f1238]">
                  {marksEarned} / 50 Marks ({pctScore}%)
                </p>
                <p className="mt-1 text-xs font-semibold text-slate-600">
                  {correctCount} of {questions.length} questions answered correctly
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setAnswers({});
                    setIndex(0);
                    setDone(false);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#5e3168] bg-white px-5 py-2.5 text-xs font-extrabold text-[#5e3168] hover:bg-purple-50 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Retake Quiz</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-full bg-[#5e3168] px-6 py-2.5 text-xs font-extrabold text-white shadow-md hover:bg-[#492252] cursor-pointer"
                >
                  Back to Portal
                </button>
              </div>
            </motion.div>
          ) : (
            <AnimatePresence mode="wait">
              <motion.div
                key={index}
                initial={reduce ? false : { opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduce ? undefined : { opacity: 0, y: -16 }}
                transition={{ duration: 0.25 }}
                className="space-y-5"
              >
                <div className="text-center">
                  <p className="mb-1.5 font-mono text-[11px] font-extrabold uppercase tracking-widest text-[#4e2758]/80">
                    Question {index + 1} of {questions.length}
                  </p>
                  <h3 className="text-lg font-extrabold leading-snug text-[#291031] sm:text-2xl">
                    {matchData.cleanPrompt}
                  </h3>

                  {(q.assertion || q.reason || q.statement1 || q.statement2 || q.sequenceItems?.length) && (
                    <div className="mt-3 space-y-1.5 rounded-2xl bg-white/65 p-3.5 text-left text-xs font-semibold text-[#291031]">
                      {q.assertion && <p><strong>Assertion (A):</strong> {q.assertion}</p>}
                      {q.reason && <p><strong>Reason (R):</strong> {q.reason}</p>}
                      {q.statement1 && <p><strong>Statement I:</strong> {q.statement1}</p>}
                      {q.statement2 && <p><strong>Statement II:</strong> {q.statement2}</p>}
                      {q.sequenceItems?.length > 0 && <p>{q.sequenceItems.join(' • ')}</p>}
                    </div>
                  )}

                  {maxMatchRows > 0 && (
                    <div className="mt-3 grid grid-cols-2 gap-2 rounded-2xl bg-white/65 p-3 text-left text-xs font-semibold text-[#291031]">
                      <div className="space-y-1">
                        <p className="font-extrabold uppercase text-[#5e3168]">List I</p>
                        {matchData.itemsI.map((it, i) => <p key={i}>{it}</p>)}
                      </div>
                      <div className="space-y-1">
                        <p className="font-extrabold uppercase text-[#5e3168]">List II</p>
                        {matchData.itemsII.map((it, i) => <p key={i}>{it}</p>)}
                      </div>
                    </div>
                  )}
                </div>

                {/* 4 Rounded Plum Option Pills with White Circular Letter Badges */}
                <div className="mx-auto max-w-md space-y-3">
                  {(q.options || []).map((opt, optIdx) => {
                    const isPicked = picked === optIdx;
                    const isRight = optIdx === q.correctIndex;
                    const showResult = picked !== undefined;

                    let pillBg = '#683b72';
                    let animateObj = { opacity: 1, x: 0, scale: 1 };
                    if (showResult && isRight) {
                      pillBg = '#15803d';
                      animateObj = { opacity: 1, x: 0, scale: [1, 1.04, 1] };
                    } else if (showResult && isPicked && !isRight) {
                      pillBg = '#be123c';
                      animateObj = { opacity: 1, x: [0, -8, 8, -6, 6, 0], scale: 1 };
                    }

                    return (
                      <motion.button
                        key={optIdx}
                        type="button"
                        disabled={showResult}
                        initial={reduce ? false : { opacity: 0, x: -20 }}
                        animate={animateObj}
                        transition={{ ...SPRING, delay: showResult ? 0 : optIdx * 0.07 }}
                        whileHover={!showResult ? { scale: 1.02 } : undefined}
                        whileTap={!showResult ? { scale: 0.98 } : undefined}
                        onClick={() => handlePick(optIdx)}
                        className="flex w-full items-center gap-3.5 rounded-full px-3 py-2.5 text-left text-white shadow-md transition-colors cursor-pointer disabled:cursor-default"
                        style={{ backgroundColor: pillBg }}
                      >
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-sm font-black text-[#4e2758]">
                          {showResult && isRight ? (
                            <Check className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                          ) : showResult && isPicked && !isRight ? (
                            <X className="h-4 w-4 text-rose-700" aria-hidden="true" />
                          ) : (
                            LETTERS[optIdx] || `${optIdx + 1}.`
                          )}
                        </span>
                        <span className="text-sm font-bold leading-snug sm:text-base">{opt}</span>
                      </motion.button>
                    );
                  })}
                </div>

                {/* Explanation + Next Button */}
                {picked !== undefined && (
                  <motion.div
                    initial={reduce ? false : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mx-auto max-w-md space-y-3"
                  >
                    {q.explanation && (
                      <div className="rounded-2xl bg-white/85 p-3.5 text-xs leading-relaxed text-[#291031] shadow-sm">
                        <strong className="text-[#5e3168]">Explanation:</strong> {q.explanation}
                      </div>
                    )}
                    <div className="flex justify-center">
                      <button
                        type="button"
                        onClick={handleNext}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#4e2758] px-7 py-2.5 text-sm font-extrabold text-white shadow-lg hover:bg-[#3a1b42] cursor-pointer"
                      >
                        <span>{index < questions.length - 1 ? 'Next Question' : 'See My Score'}</span>
                        <ChevronRight className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </motion.div>
                )}
              </motion.div>
            </AnimatePresence>
          )}
        </div>
      </div>
    </dialog>
  );
}
