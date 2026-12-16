import { motion, useReducedMotion } from 'framer-motion';
import { Check, Lightbulb, RotateCw, Sparkles, X } from 'lucide-react';

const LETTERS = ['A', 'B', 'C', 'D'];
const POP = { type: 'spring', stiffness: 420, damping: 18 };

/** Pick up to three other keywords from the deck as wrong answers, stable for a card. */
export function buildChoices(card, cards) {
  const others = [...new Set(cards.map((c) => c.keyword).filter((k) => k && k !== card.keyword))];
  let seed = [...String(card.id || card.keyword)].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7);
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
  for (let i = others.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [others[i], others[j]] = [others[j], others[i]];
  }
  const picks = [card.keyword, ...others.slice(0, 3)];
  for (let i = picks.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [picks[i], picks[j]] = [picks[j], picks[i]];
  }
  return picks;
}

/**
 * Landscape "It's Flashcard" card with 3D flip-back explanation & Exam Tip on wrong answer.
 */
export default function QuizTimeCard({
  card,
  choices,
  picked,
  flipped = false,
  onToggleFlip,
  onPick,
  points,
  footer,
}) {
  const reduce = useReducedMotion();
  const answered = picked != null;
  const hasChoices = choices.length >= 2;
  const isWrong = answered && picked !== card.keyword;
  const examTip =
    card.examTip && card.examTip.trim()
      ? card.examTip.trim()
      : `Link "${card.keyword}" with its primary theorist, publication year, and key UGC-NET passage clues.`;

  return (
    <div className="w-full" style={{ perspective: '1600px' }}>
      <motion.div
        animate={{ rotateY: flipped ? 180 : 0 }}
        transition={reduce ? { duration: 0 } : { duration: 0.55, type: 'spring', stiffness: 220, damping: 22 }}
        style={{ transformStyle: 'preserve-3d' }}
        className="relative w-full"
      >
        {/* FRONT FACE (Landscape 2-column layout: Question on left, Options on right) */}
        <div
          className="qt-card w-full"
          style={{
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
            padding: '1.5rem 1.75rem',
          }}
        >
          <div className="qt-grid" aria-hidden="true" />

          <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 pb-3">
            <div className="flex items-center gap-2">
              <span className="qt-tag">It&rsquo;s</span>
              <h3 className="qt-banner text-lg! sm:text-xl!">Flashcard</h3>
            </div>
            <span className="rounded-full bg-white/90 px-3 py-1 text-[11px] font-extrabold text-indigo-950 border border-indigo-950/20">
              {footer}
            </span>
          </div>

          <div className="qt-panel relative z-10 grid gap-5 md:grid-cols-12 md:items-center">
            {/* Left: Question */}
            <div className="md:col-span-6 space-y-3">
              <p className="qt-question text-base! sm:text-lg! leading-relaxed!">
                {hasChoices ? (
                  <>
                    Which term means:{' '}
                    <span className="qt-def">&ldquo;{card.definition || 'No meaning added yet.'}&rdquo;</span>
                  </>
                ) : (
                  <>
                    What does <strong>{card.keyword}</strong> mean?
                  </>
                )}
              </p>

              {answered && !isWrong && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.92 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={POP}
                  className="rounded-2xl border-2 border-emerald-600 bg-emerald-50 p-3 text-xs font-extrabold text-emerald-900"
                >
                  Correct! &ldquo;{card.keyword}&rdquo; — {examTip}
                </motion.div>
              )}

              {onToggleFlip && (
                <button
                  type="button"
                  onClick={onToggleFlip}
                  className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#1a1a1a] bg-amber-100 px-3.5 py-1.5 text-xs font-extrabold text-[#1a1a1a] hover:bg-amber-200 cursor-pointer"
                >
                  <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Flip for Explanation &amp; Exam Tip</span>
                </button>
              )}
            </div>

            {/* Right: Options */}
            <div className="md:col-span-6">
              {hasChoices ? (
                <ul className="qt-options">
                  {choices.map((choice, idx) => {
                    const isRight = choice === card.keyword;
                    const state = !answered ? '' : isRight ? 'is-right' : choice === picked ? 'is-wrong' : 'is-dim';
                    return (
                      <li key={choice}>
                        <motion.button
                          type="button"
                          className={`qt-option ${state}`}
                          disabled={answered}
                          onClick={() => onPick(choice)}
                          whileTap={answered ? undefined : { x: 2, y: 2 }}
                          animate={state === 'is-wrong' && !reduce ? { x: [0, -6, 6, -4, 4, 0] } : { x: 0 }}
                          transition={{ duration: 0.35 }}
                        >
                          <span>
                            {LETTERS[idx]}) {choice}
                          </span>
                          {state === 'is-right' && <Check className="h-4 w-4 shrink-0" aria-label="Correct" />}
                          {state === 'is-wrong' && <X className="h-4 w-4 shrink-0" aria-label="Incorrect" />}
                        </motion.button>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <div className="rounded-2xl border-2 border-[#1a1a1a] bg-amber-50 p-4 text-sm font-bold text-[#1a1a1a]">
                  {card.definition || 'No meaning added yet.'}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* BACK FACE (Flipped Explanation + Exam Tip on Wrong Answer) */}
        <div
          className="qt-card absolute inset-0 w-full overflow-y-auto"
          style={{
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
            transform: 'rotateY(180deg)',
            padding: '1.5rem 1.75rem',
          }}
        >
          <div className="qt-grid" aria-hidden="true" />

          <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 pb-3">
            <div className="flex items-center gap-2">
              <span className="qt-tag bg-rose-600! text-white!">Review</span>
              <h3 className="qt-banner text-lg! sm:text-xl!">Explanation &amp; Exam Tip</h3>
            </div>
            {onToggleFlip && (
              <button
                type="button"
                onClick={onToggleFlip}
                className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#1a1a1a] bg-white px-3.5 py-1.5 text-xs font-extrabold text-[#1a1a1a] hover:bg-amber-100 cursor-pointer"
              >
                <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Flip Back to Question</span>
              </button>
            )}
          </div>

          <div className="qt-panel relative z-10 grid gap-4 md:grid-cols-12">
            <div className="md:col-span-7 space-y-2.5">
              <p className="text-xs font-extrabold uppercase tracking-wider text-rose-700">
                {isWrong ? `You picked "${picked}" — Correct Answer:` : 'Correct Answer:'}
              </p>
              <p className="text-xl font-black text-indigo-950">{card.keyword}</p>
              <p className="text-sm leading-relaxed text-slate-700">
                {card.definition || 'Review the primary text and theorist notes.'}
              </p>
              {points.length > 0 && (
                <ul className="qt-points pt-1">
                  {points.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              )}
            </div>

            <div className="md:col-span-5 flex flex-col justify-between rounded-2xl border-2 border-[#1a1a1a] bg-amber-100 p-4">
              <div className="space-y-2">
                <p className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-amber-950">
                  <Lightbulb className="h-4 w-4 text-amber-700" aria-hidden="true" />
                  Exam Tip
                </p>
                <p className="text-xs font-bold leading-relaxed text-indigo-950">{examTip}</p>
              </div>
              <p className="mt-3 inline-flex items-center gap-1 text-[11px] font-extrabold text-violet-900">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{footer}</span>
              </p>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
