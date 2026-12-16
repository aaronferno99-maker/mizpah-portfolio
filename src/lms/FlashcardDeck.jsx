import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Maximize2, RotateCw, Shuffle, X } from 'lucide-react';
import { playBuzz, playDing } from './soundEffects';
import QuizTimeCard, { buildChoices } from './QuizTimeCard';

/** The bullet points shown under the meaning on the back of a card. */
export function cardPoints(card) {
  if (Array.isArray(card.points) && card.points.some((p) => p.trim())) {
    return card.points.map((p) => p.trim()).filter(Boolean);
  }
  const source = [
    card.author,
    card.work && card.work !== 'Primary Text' ? card.work : '',
    card.year && card.year !== '—' ? `(${card.year})` : '',
  ]
    .filter((v) => v && v !== 'Core Theorist')
    .join(', ')
    .replace(', (', ' (');
  return [source, card.examTip && card.examTip !== 'Revise term alongside PYQ applications.' ? card.examTip : ''].filter(
    Boolean
  );
}

export default function FlashcardDeck({ cards, heading }) {
  const [order, setOrder] = useState(() => cards.map((_, i) => i));
  const [position, setPosition] = useState(0);
  const [picked, setPicked] = useState(null);
  const [flipped, setFlipped] = useState(false);
  const [fullScreen, setFullScreen] = useState(false);

  const cardKey = cards.map((c) => c.id).join('|');
  useEffect(() => {
    setOrder(cards.map((_, i) => i));
    setPosition(0);
    setPicked(null);
    setFlipped(false);
  }, [cardKey]);

  const total = cards.length;
  // The order resets in an effect, so fall back to the first card for the render before it does.
  const current = total ? cards[order[position]] ?? cards[Math.min(position, total - 1)] : null;

  const go = (next) => {
    setPicked(null);
    setFlipped(false);
    setPosition(Math.max(0, Math.min(total - 1, next)));
  };

  const pick = (choice) => {
    setPicked(choice);
    if (choice === current?.keyword) {
      playDing();
    } else {
      playBuzz();
      setTimeout(() => setFlipped(true), 420);
    }
  };

  const main = () => {
    if (picked == null) {
      setFlipped((f) => !f);
    } else {
      go(position < total - 1 ? position + 1 : 0);
    }
  };

  const shuffle = () => {
    const next = cards.map((_, i) => i);
    for (let i = next.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [next[i], next[j]] = [next[j], next[i]];
    }
    setOrder(next);
    go(0);
  };

  useEffect(() => {
    const onKey = (e) => {
      if (e.target.closest?.('input, textarea, select, [contenteditable="true"]')) return;
      if (e.key === 'Escape' && fullScreen) setFullScreen(false);
      else if (e.key === 'ArrowRight') go(position + 1);
      else if (e.key === 'ArrowLeft') go(position - 1);
      else if (e.key === ' ' && e.target === document.body) {
        e.preventDefault();
        main();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!total) {
    return (
      <div className="fc-empty">
        <p className="text-base font-extrabold text-indigo-950">No flashcards here yet</p>
        <p className="mt-1 text-sm text-slate-600">
          Pick another topic, or check back once your professor publishes cards for this one.
        </p>
      </div>
    );
  }

  const controls = (
    <div className="fc-controls">
      <button type="button" onClick={() => go(position - 1)} disabled={position <= 0} aria-label="Previous card" className="fc-btn">
        <ChevronLeft className="h-5 w-5" aria-hidden="true" />
      </button>
      <button type="button" onClick={main} className="fc-btn fc-btn-main">
        <RotateCw className="h-4 w-4" aria-hidden="true" />
        {picked == null ? (flipped ? 'Front' : 'Flip card') : position >= total - 1 ? 'Start over' : 'Next card'}
      </button>
      <button type="button" onClick={() => go(position + 1)} disabled={position >= total - 1} aria-label="Next card" className="fc-btn">
        <ChevronRight className="h-5 w-5" aria-hidden="true" />
      </button>
      <button type="button" onClick={shuffle} className="fc-btn">
        <Shuffle className="h-4 w-4" aria-hidden="true" />
        Shuffle
      </button>
      <span className="fc-count" aria-live="polite">
        Card {position + 1} of {total}
      </span>
    </div>
  );

  return (
    <section aria-label={`${heading} flashcards`} className="fc-stage">
      {/* Compact Landscape Preview Card (Click to Open Full Screen with Blurred Background) */}
      <div
        role="button"
        tabIndex={0}
        onClick={() => setFullScreen(true)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setFullScreen(true);
          }
        }}
        className="w-full max-w-4xl cursor-pointer transition-transform hover:scale-[1.01]"
        title="Click flashcard to open full-screen study mode"
      >
        <div className="mb-2 flex items-center justify-end">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-950 px-3 py-1 text-[11px] font-extrabold text-white shadow-xs">
            <Maximize2 className="h-3 w-3" aria-hidden="true" />
            Click Flashcard for Full-Screen Mode
          </span>
        </div>
        <div className="pointer-events-none">
          <QuizTimeCard
            key={`preview-${current.id}-${position}`}
            card={current}
            choices={buildChoices(current, cards)}
            picked={picked}
            flipped={flipped}
            onPick={() => {}}
            points={cardPoints(current)}
            footer={heading}
          />
        </div>
      </div>

      {controls}

      {/* Full-Screen Blurred Landscape Modal */}
      {fullScreen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${heading} full-screen flashcard`}
          className="fixed inset-0 z-50 flex flex-col items-center justify-start overflow-y-auto bg-indigo-950/65 p-4 pt-16 backdrop-blur-md sm:justify-center sm:p-8"
        >
          <button
            type="button"
            onClick={() => setFullScreen(false)}
            aria-label="Exit full-screen flashcard"
            className="absolute right-5 top-5 flex h-11 w-11 items-center justify-center rounded-full bg-white text-indigo-950 shadow-lg hover:bg-violet-100 cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>

          <div className="w-full max-w-5xl space-y-5">
            <QuizTimeCard
              key={`full-${current.id}-${position}`}
              card={current}
              choices={buildChoices(current, cards)}
              picked={picked}
              flipped={flipped}
              onToggleFlip={() => setFlipped((f) => !f)}
              onPick={pick}
              points={cardPoints(current)}
              footer={heading}
            />
            <div className="flex justify-center">{controls}</div>
          </div>
        </div>
      )}
    </section>
  );
}
