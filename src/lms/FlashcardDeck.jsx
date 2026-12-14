import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, RotateCw, Shuffle } from 'lucide-react';
import { playBuzz, playDing } from './soundEffects';
import QuizTimeCard, { buildChoices } from './QuizTimeCard';


/** The bullet points shown under the meaning on the back of a card. */
export function cardPoints(card) {
  if (Array.isArray(card.points) && card.points.some((p) => p.trim())) {
    return card.points.map((p) => p.trim()).filter(Boolean);
  }
  const source = [card.author, card.work && card.work !== 'Primary Text' ? card.work : '', card.year && card.year !== '—' ? `(${card.year})` : '']
    .filter((v) => v && v !== 'Core Theorist')
    .join(', ')
    .replace(', (', ' (');
  return [source, card.examTip && card.examTip !== 'Revise term alongside PYQ applications.' ? card.examTip : '']
    .filter(Boolean);
}

export default function FlashcardDeck({ cards, heading }) {
  const [order, setOrder] = useState(() => cards.map((_, i) => i));
  const [position, setPosition] = useState(0);
  const [picked, setPicked] = useState(null);

  const cardKey = cards.map((c) => c.id).join('|');
  useEffect(() => {
    setOrder(cards.map((_, i) => i));
    setPosition(0);
    setPicked(null);
  }, [cardKey]);

  const total = cards.length;
  const current = total ? cards[order[position]] : null;

  const go = (next) => {
    setPicked(null);
    setPosition(Math.max(0, Math.min(total - 1, next)));
  };
  const pick = (choice) => {
    setPicked(choice);
    if (choice === current?.keyword) playDing();
    else playBuzz();
  };
  const main = () => {
    if (picked == null) setPicked('');
    else go(position < total - 1 ? position + 1 : 0);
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
      if (e.key === 'ArrowRight') go(position + 1);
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

  return (
    <section aria-label={`${heading} flashcards`} className="fc-stage">
      <div
        className="qt-wrap"
        onTouchStart={(e) => {
          e.currentTarget.dataset.touchX = String(e.touches[0]?.clientX ?? '');
        }}
        onTouchEnd={(e) => {
          const startX = Number(e.currentTarget.dataset.touchX);
          const endX = e.changedTouches[0]?.clientX;
          if (!Number.isFinite(startX) || !Number.isFinite(endX)) return;
          const delta = endX - startX;
          if (delta < -48 && position < total - 1) go(position + 1);
          else if (delta > 48 && position > 0) go(position - 1);
        }}
      >
        <QuizTimeCard
          key={`${current.id}-${position}`}
          card={current}
          choices={buildChoices(current, cards)}
          picked={picked}
          onPick={pick}
          points={cardPoints(current)}
          footer={heading}
        />
      </div>

      <div className="fc-controls">
        <button type="button" onClick={() => go(position - 1)} disabled={position <= 0} aria-label="Previous card" className="fc-btn">
          <ChevronLeft className="h-5 w-5" aria-hidden="true" />
        </button>
        <button type="button" onClick={main} className="fc-btn fc-btn-main">
          <RotateCw className="h-4 w-4" aria-hidden="true" />
          {picked == null ? 'Show answer' : position >= total - 1 ? 'Start over' : 'Next card'}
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
    </section>
  );
}
