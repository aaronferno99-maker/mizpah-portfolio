import { PractisePrompt } from './FlashcardPractice';
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronLeft, ChevronRight, RotateCcw, Sparkles, X } from 'lucide-react';
import { titleText } from './itemTitle';
import { playBuzz, playDing } from './soundEffects';
import { RETAKE_NOTE, firstUnanswered, useQuizMarking } from './quizMarking';

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];
const POP = { type: 'spring', stiffness: 360, damping: 18 };

export function isFiftyMarkQuiz(item) {
  if (item?.type !== 'quiz') return false;
  if (item.quizLayout) return item.quizLayout === 'fifty';
  return Number(item.quizMarks) === 50 && !item.daily;
}

function QuestionExtras({ q }) {
  const lines = [];
  if (q.assertion) lines.push(`Assertion (A): ${q.assertion}`);
  if (q.reason) lines.push(`Reason (R): ${q.reason}`);
  if (q.statement1) lines.push(`Statement I: ${q.statement1}`);
  if (q.statement2) lines.push(`Statement II: ${q.statement2}`);
  if (q.sequenceItems?.length) lines.push(q.sequenceItems.join('  ·  '));

  const itemsI = q.listI || [];
  const itemsII = q.listII || [];
  const hasMatch = itemsI.length > 0 || itemsII.length > 0;

  if (!lines.length && !hasMatch) return null;
  return (
    <div className="mx-auto mt-2 max-w-xl space-y-1 rounded-2xl bg-white/70 p-3 text-left text-xs font-semibold text-[#3b1d4a] backdrop-blur-xs border border-[#5b3256]/15">
      {lines.map((l) => (
        <p key={l}>{l}</p>
      ))}
      {hasMatch && (
        <div className="grid grid-cols-2 gap-2 pt-1">
          <div>
            <p className="font-extrabold uppercase text-[10px] text-[#5b3256]">List I</p>
            {itemsI.map((it, i) => (
              <p key={i}>{it}</p>
            ))}
          </div>
          <div>
            <p className="font-extrabold uppercase text-[10px] text-[#5b3256]">List II</p>
            {itemsII.map((it, i) => (
              <p key={i}>{it}</p>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function FiftyMarkQuizModal({
  item,
  previousResult,
  isInstructor,
  onClose,
  onCompleteItem,
  practice,
}) {
  const dialogRef = useRef(null);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [done, setDone] = useState(false);
  const [isRetake, setIsRetake] = useState(false);
  const { questions, mark, submit, busy, error } = useQuizMarking(item);

  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    if (item && !d.open) d.showModal();
    if (!item && d.open) d.close();
  }, [item]);

  useEffect(() => {
    if (!item) return;
    setIndex(firstUnanswered(item));
    setAnswers(item.myPicks || {});
    setDone(false);
  }, [item?.id]);

  if (!item) {
    return <dialog ref={dialogRef} className="clay-dialog" />;
  }

  const q = questions[index];
  const picked = q ? answers[index] : undefined;
  const hasPicked = picked !== undefined && picked !== null;
  const isCorrect = hasPicked && picked === q?.correctIndex;

  const correctCount = questions.reduce(
    (sum, qq, idx) => sum + (answers[idx] === qq.correctIndex ? 1 : 0),
    0
  );

  const handlePick = async (optIdx) => {
    if (hasPicked || !q) return;
    const marked = await mark(index, optIdx);
    if (!marked?.isOpen()) return;
    setAnswers((prev) => ({ ...prev, [index]: marked.pick }));
    if (marked.isCorrect) playDing();
    else playBuzz();
  };

  const handleNext = async () => {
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
    if (!isInstructor && !result.isRetake && onCompleteItem) {
      onCompleteItem(item, result.pct, result.answers);
    }
  };

  const pctScore = questions.length ? Math.round((correctCount / questions.length) * 100) : 0;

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
        className={`relative w-full px-4 py-5 sm:px-8 sm:py-6 ${
          done ? 'min-h-full overflow-y-auto' : 'h-dvh overflow-hidden flex flex-col justify-between'
        }`}
        style={{
          background:
            'radial-gradient(circle at 18% 15%, #f5e6ff 0%, #dfc2fa 45%, #cda6f5 100%)',
        }}
      >
        {/* Animated Floating Question Mark Watermarks + Soft Light Sweep */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 select-none overflow-hidden opacity-25"
        >
          <motion.div
            animate={{ x: ['-15%', '15%', '-15%'], opacity: [0.18, 0.35, 0.18] }}
            transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute -inset-24 bg-gradient-to-tr from-transparent via-white/30 to-transparent"
          />
          <motion.span
            animate={{ y: [0, -18, 0], rotate: [-14, -6, -14], scale: [1, 1.05, 1] }}
            transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute -left-6 top-6 text-[16rem] font-black text-white"
          >
            ?
          </motion.span>
          <motion.span
            animate={{ y: [0, 20, 0], rotate: [10, 18, 10], scale: [1, 1.06, 1] }}
            transition={{ duration: 5.2, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute right-8 top-1/4 text-[18rem] font-black text-white"
          >
            ?
          </motion.span>
          <motion.span
            animate={{ y: [0, -14, 0], rotate: [-8, 4, -8] }}
            transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute bottom-2 left-1/4 text-[14rem] font-black text-white"
          >
            ?
          </motion.span>
        </div>

        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close 50-mark quiz"
          className="absolute right-4 top-4 z-20 flex h-10 w-10 items-center justify-center rounded-full bg-white/85 text-[#4a2559] shadow-md hover:bg-white cursor-pointer"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>

        {/* Top Header — Large Quiz Time! Ribbon */}
        <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-col items-center text-center">
          <div className="inline-flex flex-col items-center">
            <motion.div
              initial={{ opacity: 0, y: -24, scale: 0.55, rotate: -10 }}
              animate={{ opacity: 1, y: 0, scale: 1, rotate: -2 }}
              transition={POP}
              className="rounded-xl bg-[#5b3256] px-10 py-2 shadow-xl"
            >
              <span className="text-4xl font-black tracking-tight text-white sm:text-5xl">
                Quiz
              </span>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: 18, scale: 0.55, rotate: 8 }}
              animate={{ opacity: 1, y: 0, scale: 1, rotate: 1.5 }}
              transition={{ ...POP, delay: 0.14 }}
              className="-mt-2 rounded-xl bg-[#4a2549] px-9 py-1.5 shadow-lg"
            >
              <span className="text-3xl font-black tracking-tight text-white sm:text-4xl">
                Time!
              </span>
            </motion.div>
          </div>

          <h2 id="fifty-quiz-title" className="mt-3 text-sm font-extrabold uppercase tracking-wider text-[#3b1d4a] sm:text-base">
            {titleText(item.title)} • {item.quizMarks || 50} Marks
          </h2>
          {!done && questions.length > 0 && (
            <p className="mt-1 rounded-full bg-white/75 px-4 py-1 font-mono text-xs font-extrabold text-[#3b1d4a] shadow-2xs">
              Question {index + 1} of {questions.length}
              {previousResult && ` • Your score: ${previousResult.pct}%`}
            </p>
          )}
        </div>

        {/* Main Single-Page Area */}
        {!questions.length ? (
          <div className="relative z-10 mx-auto my-auto max-w-lg rounded-3xl bg-white/85 p-8 text-center font-bold text-[#4a2559]">
            This quiz has no questions yet.
          </div>
        ) : done ? (
          <div className="relative z-10 mx-auto mt-6 w-full max-w-3xl space-y-5 pb-8">
            <div className="rounded-3xl border border-white/70 bg-white/90 p-6 text-center shadow-xl backdrop-blur-md">
              <Sparkles className="mx-auto h-9 w-9 text-[#5b3256]" aria-hidden="true" />
              <p className="mt-2 font-mono text-xs font-extrabold uppercase tracking-wider text-[#5b3256]">
                Quiz Completed
              </p>
              <p className="mt-1 text-4xl font-black text-[#3b1d4a]">
                {correctCount} / {questions.length} ({pctScore}%)
              </p>
              {isRetake && !isInstructor && <p className="mt-2 text-sm font-bold text-[#4a2559]">{RETAKE_NOTE}</p>}
              <div className="mt-4 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setAnswers({});
                    setIndex(0);
                    setDone(false);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#5b3256] px-5 py-2.5 text-xs font-extrabold text-white shadow cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Retake Quiz</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-full bg-white px-5 py-2.5 text-xs font-extrabold text-[#4a2559] shadow cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>

            <PractisePrompt practice={practice} variant="plum" />

            <div className="space-y-3">
              <h3 className="text-sm font-extrabold uppercase tracking-wider text-[#4a2559]">
                Answer Key &amp; Explanations
              </h3>
              {questions.map((qq, idx) => {
                const chosen = answers[idx];
                const ok = chosen === qq.correctIndex;
                return (
                  <div
                    key={qq.id || idx}
                    className={`rounded-2xl border p-4 text-xs shadow-xs ${
                      ok ? 'border-emerald-300 bg-white/90' : 'border-rose-300 bg-white/90'
                    }`}
                  >
                    <p className="font-extrabold text-[#3b1d4a]">
                      Q{idx + 1}. {qq.prompt}
                    </p>
                    <p className={`mt-1 font-bold ${ok ? 'text-emerald-700' : 'text-rose-700'}`}>
                      Your answer: {chosen != null ? `${LETTERS[chosen]}. ${qq.options?.[chosen]}` : 'Skipped'} • Correct:{' '}
                      {LETTERS[qq.correctIndex]}. {qq.options?.[qq.correctIndex]}
                    </p>
                    <p className="mt-1.5 rounded-xl bg-[#f7efff] p-2.5 text-[#4a2559]">
                      <span className="font-extrabold">Explanation: </span>
                      {qq.explanation || 'Review the corresponding Paper 1 / Paper 2 unit notes.'}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <>
            {/* Single-page 2-column grid: Large Question & Options left/center, Legible Explanation in Right-Side Corner */}
            <div className="relative z-10 mx-auto my-auto grid w-full max-w-6xl items-center gap-6 lg:grid-cols-[1fr_390px]">
              <AnimatePresence mode="wait">
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -14 }}
                  transition={{ duration: 0.22 }}
                  className="space-y-5"
                >
                  <motion.div
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={POP}
                    className="text-center"
                  >
                    <p className="text-2xl font-extrabold leading-snug text-[#271033] sm:text-3xl">
                      {q.prompt}
                    </p>
                    <QuestionExtras q={q} />
                  </motion.div>

                  <div className="mx-auto max-w-xl space-y-3">
                    {(q.options || []).map((opt, oIdx) => {
                      const isSelected = picked === oIdx;
                      const isRightOpt = oIdx === q.correctIndex;
                      let pillBg = '#5b3256';
                      if (hasPicked) {
                        if (isRightOpt) pillBg = '#15803d';
                        else if (isSelected) pillBg = '#be123c';
                        else pillBg = '#7b5a78';
                      }

                      return (
                        <motion.button
                          key={oIdx}
                          type="button"
                          disabled={hasPicked || busy}
                          onClick={() => handlePick(oIdx)}
                          initial={{ opacity: 0, x: -36, scale: 0.95 }}
                          animate={
                            hasPicked && isSelected && !isRightOpt
                              ? { opacity: 1, x: [0, -8, 8, -5, 5, 0], scale: 1 }
                              : hasPicked && isRightOpt
                                ? { opacity: 1, x: 0, scale: [1, 1.03, 1] }
                                : { opacity: 1, x: 0, scale: 1 }
                          }
                          transition={{ ...POP, delay: hasPicked ? 0 : 0.08 + oIdx * 0.09 }}
                          whileHover={hasPicked ? undefined : { scale: 1.02 }}
                          whileTap={hasPicked ? undefined : { scale: 0.98 }}
                          className="flex w-full items-center gap-4 rounded-full px-4 py-3 text-left text-white shadow-lg cursor-pointer"
                          style={{ backgroundColor: pillBg }}
                        >
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-base font-black text-[#4a2559] shadow-xs">
                            {hasPicked && isRightOpt ? (
                              <Check className="h-5 w-5 text-emerald-700" aria-hidden="true" />
                            ) : (
                              `${LETTERS[oIdx]}.`
                            )}
                          </span>
                          <span className="flex-1 text-base font-extrabold sm:text-lg">{opt}</span>
                        </motion.button>
                      );
                    })}
                  </div>
                </motion.div>
              </AnimatePresence>

              {/* Right-Side Corner Explanation Panel */}
              <aside aria-live="polite" className="lg:self-center">
                {hasPicked ? (
                  <motion.div
                    initial={{ opacity: 0, x: 24, scale: 0.96 }}
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    transition={POP}
                    className={`rounded-3xl border-2 p-5 shadow-xl backdrop-blur-md ${
                      isCorrect
                        ? 'border-emerald-400 bg-emerald-50/95 text-emerald-950'
                        : 'border-rose-400 bg-rose-50/95 text-rose-950'
                    }`}
                  >
                    <p className="font-mono text-xs font-black uppercase tracking-wider">
                      {isCorrect ? 'Correct Answer!' : `Incorrect — Answer is ${LETTERS[q.correctIndex]}`}
                    </p>
                    <p className="mt-2.5 text-sm leading-relaxed font-semibold sm:text-base">
                      <span className="font-extrabold">Explanation: </span>
                      {q.explanation || 'Review the corresponding unit notes and theorist references.'}
                    </p>
                  </motion.div>
                ) : (
                  <div className="hidden rounded-3xl border border-white/70 bg-white/55 p-5 text-sm font-semibold text-[#3b1d4a] backdrop-blur-xs lg:block">
                    <p className="font-mono text-xs font-extrabold uppercase tracking-wider text-[#5b3256]">
                      Explanation Panel
                    </p>
                    <p className="mt-2 text-sm leading-relaxed text-[#3b1d4a]/85">
                      Select an option on the left to view the instant answer &amp; explanation here.
                    </p>
                  </div>
                )}
              </aside>
            </div>

            {error && (
              <p role="alert" className="relative z-10 mx-auto rounded-full bg-white px-4 py-2 text-sm font-bold text-rose-800">
                {error}
              </p>
            )}

            {/* Bottom Navigation */}
            <div className="relative z-10 mx-auto flex w-full max-w-xl items-center justify-between pt-2">
              <button
                type="button"
                disabled={index === 0}
                onClick={() => setIndex(Math.max(0, index - 1))}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-5 py-2.5 text-sm font-extrabold text-[#4a2559] shadow disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                <span>Back</span>
              </button>
              <button
                type="button"
                disabled={!hasPicked || busy}
                onClick={handleNext}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#4a2549] px-6 py-2.5 text-sm font-extrabold text-white shadow disabled:opacity-40 cursor-pointer"
              >
                <span>{index < questions.length - 1 ? 'Next Question' : 'Finish & View Score'}</span>
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </>
        )}
      </div>
    </dialog>
  );
}
