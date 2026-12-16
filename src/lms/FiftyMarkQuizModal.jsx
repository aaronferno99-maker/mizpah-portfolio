import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronLeft, ChevronRight, RotateCcw, Sparkles, X } from 'lucide-react';
import { playBuzz, playDing } from './soundEffects';

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

export function isFiftyMarkQuiz(item) {
  return item?.type === 'quiz' && Number(item.quizMarks) === 50 && !item.daily;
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
    <div className="mx-auto mt-3 max-w-xl space-y-2 rounded-2xl bg-white/65 p-3.5 text-left text-xs font-semibold text-[#3b1d4a] backdrop-blur-xs border border-[#5b3256]/15">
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
}) {
  const dialogRef = useRef(null);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [done, setDone] = useState(false);

  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    if (item && !d.open) d.showModal();
    if (!item && d.open) d.close();
  }, [item]);

  useEffect(() => {
    if (!item) return;
    setIndex(0);
    setAnswers({});
    setDone(false);
  }, [item?.id]);

  if (!item) {
    return <dialog ref={dialogRef} className="clay-dialog" />;
  }

  const questions = item.questions || [];
  const q = questions[index];
  const picked = q ? answers[index] : undefined;
  const hasPicked = picked !== undefined && picked !== null;
  const isCorrect = hasPicked && picked === q?.correctIndex;

  const correctCount = questions.reduce(
    (sum, qq, idx) => sum + (answers[idx] === qq.correctIndex ? 1 : 0),
    0
  );

  const handlePick = (optIdx) => {
    if (hasPicked || !q) return;
    const nextAnswers = { ...answers, [index]: optIdx };
    setAnswers(nextAnswers);
    if (optIdx === q.correctIndex) playDing();
    else playBuzz();
  };

  const handleNext = () => {
    if (index < questions.length - 1) {
      setIndex(index + 1);
      return;
    }
    const pct = questions.length ? Math.round((correctCount / questions.length) * 100) : 0;
    setDone(true);
    if (!isInstructor && onCompleteItem) {
      onCompleteItem(item, pct, answers);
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
        className="relative min-h-full w-full overflow-hidden px-4 py-7 sm:px-8 sm:py-10"
        style={{
          background:
            'radial-gradient(circle at 18% 15%, #f5e6ff 0%, #dfc2fa 45%, #cda6f5 100%)',
        }}
      >
        {/* Subtle Question Mark Watermarks */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 select-none overflow-hidden opacity-15"
        >
          <span className="absolute -left-6 top-6 -rotate-12 text-[14rem] font-black text-white">?</span>
          <span className="absolute right-8 top-1/3 rotate-12 text-[16rem] font-black text-white">?</span>
          <span className="absolute bottom-4 left-1/4 -rotate-6 text-[12rem] font-black text-white">?</span>
        </div>

        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close 50-mark quiz"
          className="absolute right-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white/80 text-[#4a2559] shadow-md hover:bg-white cursor-pointer"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>

        <div className="relative z-10 mx-auto max-w-2xl">
          {/* Quiz Time! Tilted Ribbon Header (from reference style) */}
          <div className="flex flex-col items-center text-center">
            <div className="inline-flex flex-col items-center">
              <div className="-rotate-2 rounded-lg bg-[#5b3256] px-8 py-1.5 shadow-lg">
                <span className="text-3xl font-black tracking-tight text-white sm:text-4xl">
                  Quiz
                </span>
              </div>
              <div className="-mt-1.5 rotate-1 rounded-lg bg-[#4a2549] px-7 py-1 shadow-md">
                <span className="text-2xl font-black tracking-tight text-white sm:text-3xl">
                  Time!
                </span>
              </div>
            </div>

            <h2 id="fifty-quiz-title" className="mt-4 text-sm font-extrabold uppercase tracking-wider text-[#4a2559]">
              {item.title} • 50 Marks
            </h2>
            {!done && questions.length > 0 && (
              <p className="mt-1 rounded-full bg-white/60 px-3 py-0.5 font-mono text-xs font-extrabold text-[#4a2559]">
                Question {index + 1} of {questions.length}
                {previousResult && ` • Previous Best: ${previousResult.pct}%`}
              </p>
            )}
          </div>

          {!questions.length ? (
            <div className="mt-10 rounded-3xl bg-white/80 p-8 text-center font-bold text-[#4a2559]">
              This 50-mark quiz has no questions yet.
            </div>
          ) : done ? (
            <div className="mt-7 space-y-5">
              <div className="rounded-3xl border border-white/70 bg-white/85 p-6 text-center shadow-xl backdrop-blur-md">
                <Sparkles className="mx-auto h-9 w-9 text-[#5b3256]" aria-hidden="true" />
                <p className="mt-2 font-mono text-xs font-extrabold uppercase tracking-wider text-[#5b3256]">
                  50-Mark Quiz Completed
                </p>
                <p className="mt-1 text-4xl font-black text-[#3b1d4a]">
                  {correctCount} / {questions.length} ({pctScore}%)
                </p>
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

              {/* Full Explanation Review */}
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
            <AnimatePresence mode="wait">
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.2 }}
                className="mt-7 space-y-6"
              >
                {/* Centered Prompt */}
                <div className="text-center">
                  <p className="text-xl font-bold leading-snug text-[#2f153b] sm:text-2xl">
                    {q.prompt}
                  </p>
                  <QuestionExtras q={q} />
                </div>

                {/* Plum Pill Option Buttons */}
                <div className="mx-auto max-w-md space-y-3">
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
                      <button
                        key={oIdx}
                        type="button"
                        disabled={hasPicked}
                        onClick={() => handlePick(oIdx)}
                        className="flex w-full items-center gap-3.5 rounded-full px-3 py-2.5 text-left text-white shadow-md transition hover:scale-[1.01] disabled:hover:scale-100 cursor-pointer"
                        style={{ backgroundColor: pillBg }}
                      >
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-sm font-black text-[#4a2559] shadow-xs">
                          {hasPicked && isRightOpt ? (
                            <Check className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                          ) : (
                            `${LETTERS[oIdx]}.`
                          )}
                        </span>
                        <span className="flex-1 text-sm font-bold sm:text-base">{opt}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Immediate Explanation Box after selecting */}
                {hasPicked && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`mx-auto max-w-md rounded-2xl border p-4 text-xs shadow-md ${
                      isCorrect
                        ? 'border-emerald-300 bg-emerald-50/95 text-emerald-950'
                        : 'border-rose-300 bg-rose-50/95 text-rose-950'
                    }`}
                  >
                    <p className="font-extrabold uppercase tracking-wider">
                      {isCorrect ? 'Correct!' : `Incorrect — Answer is ${LETTERS[q.correctIndex]}`}
                    </p>
                    <p className="mt-1 leading-relaxed font-medium">
                      <span className="font-extrabold">Explanation: </span>
                      {q.explanation || 'Review the corresponding unit notes and theorist references.'}
                    </p>
                  </motion.div>
                )}

                {/* Navigation */}
                <div className="mx-auto flex max-w-md items-center justify-between pt-1">
                  <button
                    type="button"
                    disabled={index === 0}
                    onClick={() => setIndex(Math.max(0, index - 1))}
                    className="inline-flex items-center gap-1 rounded-full bg-white/80 px-4 py-2 text-xs font-extrabold text-[#4a2559] shadow disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    <span>Back</span>
                  </button>
                  <button
                    type="button"
                    disabled={!hasPicked}
                    onClick={handleNext}
                    className="inline-flex items-center gap-1 rounded-full bg-[#4a2549] px-5 py-2 text-xs font-extrabold text-white shadow disabled:opacity-40 cursor-pointer"
                  >
                    <span>{index < questions.length - 1 ? 'Next Question' : 'Finish & View Score'}</span>
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </motion.div>
            </AnimatePresence>
          )}
        </div>
      </div>
    </dialog>
  );
}
