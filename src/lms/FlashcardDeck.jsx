import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, RotateCw, Shuffle } from 'lucide-react';
import { playCardFlip, playSuccessChord, playTone } from './soundEffects';
import { placeItem } from './syllabus';
import QuizTimeCard, { buildChoices } from './QuizTimeCard';

const STYLE_KEY = 'lms-flashcard-style';
const readStyle = () => {
  try {
    return localStorage.getItem(STYLE_KEY) === 'classic' ? 'classic' : 'quiz';
  } catch {
    return 'quiz';
  }
};

const PILL_COLORS = ['#66cd7a', '#f052d6', '#ff6633', '#8b5cf6'];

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

function CardFront({ card }) {
  return (
    <div className="fc-face fc-front">
      <div className="fc-pattern" aria-hidden="true" />
      <div className="fc-cream" aria-hidden="true" />
      <div className="fc-title-band">
        <h3 className="fc-title">{card.keyword || 'Untitled card'}</h3>
      </div>
      <div className="fc-cream" aria-hidden="true" />
      <div className="fc-pattern" aria-hidden="true" />
    </div>
  );
}

function CardBack({ card }) {
  const points = cardPoints(card);
  return (
    <div className="fc-face fc-back">
      <p className="fc-meaning">{card.definition || 'No meaning added yet.'}</p>
      {points.length > 0 && (
        <ul className="fc-points">
          {points.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Cover card, like the first page of a printed flashcard set. */
function CoverCard({ heading, pills, onPick }) {
  const words = heading.split(' ');
  const script = words.length > 1 ? words.slice(0, -1).join(' ') : '';
  const bold = words[words.length - 1];
  return (
    <div className="fc-cover">
      <div className="fc-pattern" aria-hidden="true" />
      <div className="fc-cover-body">
        {script && <p className="fc-script">{script}</p>}
        <p className="fc-cover-bold">{bold}</p>
        <p className="fc-script">Flashcards</p>
        <div className="fc-pills">
          {pills.map((pill, idx) => (
            <button
              key={pill.label}
              type="button"
              onClick={() => onPick(pill.index)}
              className="fc-pill"
              style={{ background: PILL_COLORS[idx % PILL_COLORS.length] }}
            >
              {pill.label}
            </button>
          ))}
        </div>
      </div>
      <div className="fc-pattern" aria-hidden="true" />
    </div>
  );
}

export default function FlashcardDeck({ cards, heading }) {
  const [order, setOrder] = useState(() => cards.map((_, i) => i));
  const [position, setPosition] = useState(() => (readStyle() === 'quiz' ? 0 : -1)); // -1 is the cover
  const [flipped, setFlipped] = useState(false);
  const [cardStyle, setCardStyle] = useState(readStyle);
  const [picked, setPicked] = useState(null);
  const quiz = cardStyle === 'quiz';

  const cardKey = cards.map((c) => c.id).join('|');
  useEffect(() => {
    setOrder(cards.map((_, i) => i));
    setPosition(quiz ? 0 : -1);
    setFlipped(false);
    setPicked(null);
  }, [cardKey]);

  const chooseStyle = (next) => {
    setCardStyle(next);
    try {
      localStorage.setItem(STYLE_KEY, next);
    } catch {
      /* private mode */
    }
    setFlipped(false);
    setPicked(null);
    if (next === 'quiz' && position < 0) setPosition(0);
  };

  const pills = useMemo(() => {
    const bySubtopic = new Map();
    cards.forEach((c, i) => {
      const label = placeItem(c).subtopic;
      if (label && !bySubtopic.has(label)) bySubtopic.set(label, i);
    });
    if (bySubtopic.size > 1) {
      return [...bySubtopic].slice(0, 6).map(([label, index]) => ({ label, index }));
    }
    return cards.slice(0, 4).map((c, index) => ({ label: c.keyword, index }));
  }, [cards]);

  const total = cards.length;
  const current = position >= 0 ? cards[order[position]] : null;

  const go = (next) => {
    setFlipped(false);
    setPicked(null);
    setPosition(Math.max(quiz ? 0 : -1, Math.min(total - 1, next)));
  };
  const pick = (choice) => {
    setPicked(choice);
    if (choice === current?.keyword) playSuccessChord();
    else playTone({ freq: 220, duration: 0.18, type: 'triangle' });
  };
  const flip = () => {
    if (quiz) {
      if (picked == null) setPicked('');
      else go(position < total - 1 ? position + 1 : 0);
      return;
    }
    if (!current) {
      go(0);
      return;
    }
    playCardFlip();
    setFlipped((f) => !f);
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
        flip();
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
      <div className="fc-style-switch" role="group" aria-label="Card style">
        <button type="button" aria-pressed={quiz} onClick={() => chooseStyle('quiz')}>
          Quiz Time
        </button>
        <button type="button" aria-pressed={!quiz} onClick={() => chooseStyle('classic')}>
          Classic
        </button>
      </div>

      {quiz && current ? (
        <div className="qt-wrap">
          <QuizTimeCard
            key={`${current.id}-${position}`}
            card={current}
            choices={buildChoices(current, cards)}
            picked={picked}
            onPick={pick}
            points={cardPoints(current)}
            footer={`${heading} · mizpah360.in`}
          />
        </div>
      ) : (
      <div className="fc-card-wrap">
        {current ? (
          <button
            type="button"
            onClick={flip}
            aria-label={flipped ? `Meaning of ${current.keyword}. Tap to see the term.` : `${current.keyword}. Tap to see the meaning.`}
            className={`fc-card ${flipped ? 'is-flipped' : ''}`}
          >
            <CardFront card={current} />
            <CardBack card={current} />
          </button>
        ) : (
          <CoverCard heading={heading} pills={pills} onPick={(index) => go(order.indexOf(index))} />
        )}
      </div>
      )}

      <div className="fc-controls">
        <button type="button" onClick={() => go(position - 1)} disabled={position <= (quiz ? 0 : -1)} aria-label="Previous card" className="fc-btn">
          <ChevronLeft className="h-5 w-5" aria-hidden="true" />
        </button>
        <button type="button" onClick={flip} className="fc-btn fc-btn-main">
          <RotateCw className="h-4 w-4" aria-hidden="true" />
          {quiz
            ? picked == null
              ? 'Show answer'
              : position >= total - 1
                ? 'Start over'
                : 'Next card'
            : current
              ? flipped
                ? 'Show term'
                : 'Show meaning'
              : 'Start'}
        </button>
        <button type="button" onClick={() => go(position + 1)} disabled={position >= total - 1} aria-label="Next card" className="fc-btn">
          <ChevronRight className="h-5 w-5" aria-hidden="true" />
        </button>
        <button type="button" onClick={shuffle} className="fc-btn">
          <Shuffle className="h-4 w-4" aria-hidden="true" />
          Shuffle
        </button>
        <span className="fc-count" aria-live="polite">
          {current ? `Card ${position + 1} of ${total}` : `${total} card${total === 1 ? '' : 's'}`}
        </span>
      </div>
    </section>
  );
}
