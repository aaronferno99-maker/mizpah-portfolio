import { useEffect, useId, useRef, useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Maximize2, RotateCw, Shuffle, Trash2, X } from 'lucide-react';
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

const OPEN_KEY = 'mizpah_flashcards_open';

/** A card a student can study: it has a question or a title. Blank drafts never reach the deck. */
function hasContent(card) {
  return Boolean((card.question || '').trim() || (card.keyword || '').trim());
}

/** onDelete (professor only) adds a Delete button for the card on screen. */
/** alwaysOpen shows the deck without the minimise arrow (used for practice after a quiz). */
export default function FlashcardDeck({ cards: allCards, heading, emptyText, onDelete, alwaysOpen = false }) {
  // Drop blank cards and repeats of the same card, which made the deck show one question twice.
  const cards = [];
  const seen = new Set();
  for (const c of allCards) {
    const sig = `${(c.question || '').trim().toLowerCase()}|${(c.keyword || '').trim().toLowerCase()}`;
    if (!hasContent(c) || seen.has(c.id) || seen.has(sig)) continue;
    seen.add(c.id);
    seen.add(sig);
    cards.push(c);
  }
  const [order, setOrder] = useState(() => cards.map((_, i) => i));
  const [position, setPosition] = useState(0);
  const [picked, setPicked] = useState(null);
  const [flipped, setFlipped] = useState(false);
  const [fullScreen, setFullScreen] = useState(false);
  const bodyId = useId();
  // The deck starts minimised; the arrow opens it. The choice is remembered in this browser.
  const [storedOpen, setOpenState] = useState(() => {
    try {
      return localStorage.getItem(OPEN_KEY) === '1';
    } catch {
      return false;
    }
  });
  const open = alwaysOpen || storedOpen;
  const setOpen = (next) => {
    setOpenState(next);
    try {
      localStorage.setItem(OPEN_KEY, next ? '1' : '0');
    } catch {
      // Private mode: the choice lasts for this visit only
    }
  };

  const cardKey = cards.map((c) => c.id).join('|');
  useEffect(() => {
    setOrder(cards.map((_, i) => i));
    setPosition(0);
    setPicked(null);
    setFlipped(false);
  }, [cardKey]);

  const deckName = /^flashcards\b/i.test(heading || '') ? heading : `${heading} flashcards`;
  const total = cards.length;
  const currentIdRef = useRef(null);
  // The order resets in an effect, so fall back to the first card for the render before it does.
  const current = total ? cards[order[position]] ?? cards[Math.min(position, total - 1)] : null;
  currentIdRef.current = current ? `${current.id}-${position}` : null;

  const go = (next) => {
    setPicked(null);
    setFlipped(false);
    setPosition(Math.max(0, Math.min(total - 1, next)));
  };

  const pick = (choice) => {
    if (picked != null) return;
    setPicked(choice);
    if (choice === current?.keyword) playDing();
    else playBuzz();
    // Turn the card over to the explanation once the answer has shown
    const id = currentIdRef.current;
    setTimeout(() => {
      if (currentIdRef.current === id) setFlipped(true);
    }, 650);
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
      if (!open && !fullScreen) return;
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
          {emptyText || 'Pick another topic, or check back once your professor publishes cards for this one.'}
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
        {picked == null ? (flipped ? 'Front' : 'Flip card') : total === 1 ? 'Try again' : position >= total - 1 ? 'Start over' : 'Next card'}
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
    <section aria-label={deckName} className="fc-stage">
      {/* Minimise / show arrow */}
      {!alwaysOpen && (
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-controls={bodyId}
        className="flex w-full max-w-4xl items-center justify-between gap-3 rounded-2xl border border-violet-200 bg-white px-4 py-3 text-start shadow-xs hover:bg-violet-50 cursor-pointer"
      >
        <span className="min-w-0">
          <span className="lms-item-title block">{deckName}</span>
          <span className="block text-xs font-semibold text-slate-500">
            {total} card{total === 1 ? '' : 's'} · {open ? 'Tap the arrow to minimise' : 'Tap the arrow to see the flashcards'}
          </span>
        </span>
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-950 text-white">
          {open ? <ChevronUp className="h-5 w-5" aria-hidden="true" /> : <ChevronDown className="h-5 w-5" aria-hidden="true" />}
          <span className="visually-hidden">{open ? 'Minimise flashcards' : 'Show flashcards'}</span>
        </span>
      </button>
      )}

      {open && (
      <>
      {/* The card itself: answer it right here; full screen is a separate button */}
      <div id={bodyId} className="w-full max-w-4xl">
        <div className="mb-2 flex items-center justify-end gap-2">
          {onDelete && (
            <button
              type="button"
              onClick={() => {
                if (window.confirm('Delete this flashcard? This cannot be undone.')) onDelete(current.id);
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-white px-3 py-1.5 text-[11px] font-extrabold text-rose-700 shadow-xs hover:bg-rose-50 cursor-pointer"
            >
              <Trash2 className="h-3 w-3" aria-hidden="true" />
              Delete card
            </button>
          )}
          <button
            type="button"
            onClick={() => setFullScreen(true)}
            className="inline-flex items-center gap-1.5 rounded-full bg-indigo-950 px-3 py-1.5 text-[11px] font-extrabold text-white shadow-xs hover:bg-violet-800 cursor-pointer"
          >
            <Maximize2 className="h-3 w-3" aria-hidden="true" />
            Full screen
          </button>
        </div>
        {!fullScreen && (
          <QuizTimeCard
            key={`card-${current.id}-${position}`}
            card={current}
            choices={buildChoices(current, cards)}
            picked={picked}
            flipped={flipped}
            onToggleFlip={() => setFlipped((f) => !f)}
            onPick={pick}
            points={cardPoints(current)}
            footer={heading}
          />
        )}
      </div>

      {controls}
      </>
      )}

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
