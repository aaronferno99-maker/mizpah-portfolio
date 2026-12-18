import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Check, RotateCw, X } from 'lucide-react';

const LETTERS = ['A', 'B', 'C', 'D'];
const POP = { type: 'spring', stiffness: 420, damping: 16 };

/** Pick up to three other keywords from the deck as wrong answers, stable for a card. */
export function buildChoices(card, cards) {
  // Question cards bring their own four options, kept in A-D order.
  if (Array.isArray(card.options) && card.options.length >= 2) return card.options;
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

function Sticker({ className, children, delay, from }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      aria-hidden="true"
      className={className}
      initial={reduce ? false : { opacity: 0, scale: 0.2, rotate: from }}
      animate={{ opacity: 1, scale: 1, rotate: 0 }}
      transition={{ ...POP, delay }}
    >
      {children}
    </motion.div>
  );
}

/**
 * A retro "It's Flashcard" card: yellow grid paper, pink title banner,
 * a white question panel and chunky answer buttons with hard shadows.
 * Each card builds itself in, like an animated story slide.
 */
export default function QuizTimeCard({ card, choices, picked, onPick, points, footer, flipped: flippedProp, onToggleFlip }) {
  const reduce = useReducedMotion();
  const answered = picked != null;
  const hasChoices = choices.length >= 2;
  const from = (props) => (reduce ? false : props);
  // A deck passes `flipped` and `onToggleFlip` and owns the flip, so its "Flip card" button and
  // the card always agree. Without them (e.g. the editor preview) the card flips itself.
  const controlled = typeof flippedProp === 'boolean' && typeof onToggleFlip === 'function';
  const [ownFlipped, setOwnFlipped] = useState(false);
  const flipped = controlled ? flippedProp : ownFlipped;

  useEffect(() => {
    setOwnFlipped(false);
  }, [card?.id]);

  useEffect(() => {
    if (answered && !controlled) {
      const timer = setTimeout(() => setOwnFlipped(true), 420);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [answered, controlled]);

  const toggleFlip = () => {
    if (!answered && hasChoices) return;
    if (controlled) onToggleFlip();
    else setOwnFlipped((f) => !f);
  };

  return (
    <motion.div
      className="qt-card cursor-pointer select-none"
      onClick={toggleFlip}
      animate={{ rotateY: flipped ? 180 : 0 }}
      transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
      style={{ transformStyle: 'preserve-3d' }}
      title={answered || !hasChoices ? 'Click or touch card to flip' : undefined}
    >
      <div className="qt-grid" aria-hidden="true" />

      {/* The card turns 180deg to show its back, so the stickers turn back with it, like the
          heading and panel do. Otherwise the back shows them mirrored, and the star lands on
          the "Points" tag in the top-left corner. */}
      <motion.div
        className="qt-stickers"
        aria-hidden="true"
        animate={{ rotateY: flipped ? 180 : 0 }}
        transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
      >
        <Sticker className="qt-star" delay={0.15} from={-120}>
          <svg viewBox="0 0 100 100">
            <path d="M50 2l9 26 24-14-8 27 25 9-25 9 8 27-24-14-9 26-9-26-24 14 8-27-25-9 25-9-8-27 24 14z" />
          </svg>
        </Sticker>
        <Sticker className="qt-splat" delay={0.35} from={90}>
          <svg viewBox="0 0 100 100">
            <path d="M50 8c6 14 14 4 18 18s16 2 14 18-4 14 8 22-12 12-16 22-14-4-22 4-12-10-24-6 0-16-12-22 10-12 2-24 14-6 14-18 12 0 18-14z" />
          </svg>
        </Sticker>
        <Sticker className="qt-squiggle" delay={0.45} from={-60}>
          <svg viewBox="0 0 60 100" fill="none">
            <path d="M30 4c-22 10 22 18 0 30s22 18 0 30 22 18 0 32" />
          </svg>
        </Sticker>
      </motion.div>

      <motion.div
        className="qt-head"
        animate={{ rotateY: flipped ? 180 : 0 }}
        transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
      >
        <motion.span
          className="qt-tag"
          initial={from({ opacity: 0, y: -14, scale: 0.6 })}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ ...POP, delay: 0.5 }}
        >
          {flipped ? 'Points' : 'It’s'}
        </motion.span>
        <motion.h3
          className="qt-banner"
          initial={from({ opacity: 0, scaleX: 0.3, scaleY: 0.6 })}
          animate={{ opacity: 1, scaleX: 1, scaleY: 1 }}
          transition={POP}
        >
          {flipped ? 'Explanation' : 'Flashcard'}
        </motion.h3>
      </motion.div>

      <motion.div
        className="qt-panel"
        initial={from({ opacity: 0, y: 24 })}
        animate={{ opacity: 1, y: 0, rotateY: flipped ? 180 : 0 }}
        transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
      >
        <motion.div
          className="qt-record"
          aria-hidden="true"
          initial={from({ x: 80, rotate: -360, opacity: 0 })}
          animate={{ x: 0, rotate: 0, opacity: 1 }}
          transition={{ duration: 0.7, delay: 0.3, ease: 'easeOut' }}
        >
          <span />
        </motion.div>

        {!flipped ? (
          <>
            <motion.p
              className="qt-question"
              initial={from({ opacity: 0, y: 8 })}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.2 }}
            >
              {card.question ? (
                card.question
              ) : hasChoices ? (
                <>
                  Which term means: <span className="qt-def">&ldquo;{card.definition || 'No meaning added yet.'}&rdquo;</span>
                </>
              ) : (
                <>What does <strong>{card.keyword}</strong> mean?</>
              )}
            </motion.p>

            {hasChoices && (
              <ul className="qt-options">
                {choices.map((choice, idx) => {
                  const isRight = choice === card.keyword;
                  const state = !answered ? '' : isRight ? 'is-right' : choice === picked ? 'is-wrong' : 'is-dim';
                  return (
                    <motion.li
                      key={choice}
                      initial={from({ clipPath: 'inset(-4px 100% -12px -4px)', opacity: 0.4 })}
                      animate={{ clipPath: 'inset(-4px -12px -12px -4px)', opacity: 1 }}
                      transition={{ duration: 0.35, delay: 0.3 + idx * 0.12, ease: 'easeOut' }}
                    >
                      <motion.button
                        type="button"
                        className={`qt-option ${state}`}
                        disabled={answered}
                        onClick={(e) => {
                          e.stopPropagation();
                          onPick(choice);
                        }}
                        whileTap={answered ? undefined : { x: 3, y: 3, boxShadow: '0 0 0 #1a1a1a' }}
                        animate={state === 'is-wrong' && !reduce ? { x: [0, -6, 6, -4, 4, 0] } : { x: 0 }}
                        transition={{ duration: 0.4 }}
                      >
                        <span>
                          {LETTERS[idx]}) {choice}
                        </span>
                        {state === 'is-right' && <Check className="h-4 w-4 shrink-0" aria-label="Correct" />}
                        {state === 'is-wrong' && <X className="h-4 w-4 shrink-0" aria-label="Not this one" />}
                      </motion.button>
                    </motion.li>
                  );
                })}
              </ul>
            )}

            {(answered || !hasChoices) && (
              <p className="mt-3 flex items-center justify-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#1a1a1a]/75">
                <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Tap card to flip for explanation</span>
              </p>
            )}
          </>
        ) : (
          <div className="space-y-3 py-1" aria-live="polite">
            <p className="qt-verdict">
              {hasChoices
                ? picked === card.keyword
                  ? `Correct! ${card.keyword}`
                  : `Answer: ${card.keyword}`
                : card.keyword}
            </p>
            <p className="qt-meaning text-base!">{card.definition || 'No meaning added yet.'}</p>
            {points.length > 0 && (
              <div className="rounded-xl border border-dashed border-[#1a1a1a]/40 bg-white/70 p-3">
                <p className="text-[11px] font-black uppercase tracking-wider text-[#1a1a1a]/80">
                  {card.question ? 'Keywords and Notes' : 'Points to be Remembered'}
                </p>
                <ul className="qt-points mt-1">
                  {points.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              </div>
            )}
            <p className="flex items-center justify-center gap-1.5 pt-1 text-xs font-extrabold uppercase tracking-wider text-[#1a1a1a]/75">
              <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Tap card to flip back</span>
            </p>
          </div>
        )}

        <p className="qt-footer">{footer}</p>
      </motion.div>
    </motion.div>
  );
}
