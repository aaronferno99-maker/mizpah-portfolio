import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, ArrowRight } from 'lucide-react';

// Each card gets one of these moods in turn, so the carousel reads like a row of different covers
const MOODS = [
  { name: 'midnight', bg: 'linear-gradient(150deg, #1b2a5c 0%, #0c1330 70%)', ink: '#eef2fb', accent: '#a9c3f7' },
  { name: 'noir', bg: 'linear-gradient(150deg, #2a0d16 0%, #0e0709 75%)', ink: '#fbeff1', accent: '#ff7d8f' },
  { name: 'paper', bg: 'linear-gradient(150deg, #f6f1e7 0%, #e5dccb 100%)', ink: '#1b1a17', accent: '#2a56c4' },
  { name: 'gilded', bg: 'linear-gradient(150deg, #1d1a12 0%, #0b0a07 75%)', ink: '#f7f0dc', accent: '#e3c16f' },
  { name: 'sky', bg: 'linear-gradient(160deg, #dfe9ff 0%, #7fa6f2 60%, #2f62d6 100%)', ink: '#0a0f22', accent: '#0a0f22' },
];

function buildItems(data) {
  const pick = (list, kind) =>
    (list || []).map((item) => ({
      id: item.id || item.title,
      kind,
      year: item.year,
      title: String(item.title || '').replace(/\.$/, ''),
      venue: item.venue || item.publisher || '',
      tags: item.tags || [],
    }));
  return [
    ...pick(data?.journalArticles, 'Journal article'),
    ...pick(data?.proceedingsChapters, 'Chapter'),
    ...pick(
      (data?.icssrAndCreative || []).filter((item) => !item.tags?.includes('Creative Publication')),
      'ICSSR proceedings'
    ),
  ]
    .filter((item) => item.title)
    .slice(0, 12);
}

export default function SelectedWork({ data, onNavigate }) {
  const items = useMemo(() => buildItems(data), [data]);
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const reduceMotion = useReducedMotion();
  const dragRef = useRef(null);
  const count = items.length;

  const go = useCallback((step) => setActive((i) => (i + step + count) % count), [count]);

  useEffect(() => {
    if (paused || reduceMotion || count < 2) return undefined;
    const timer = setInterval(() => go(1), 4200);
    return () => clearInterval(timer);
  }, [count, go, paused, reduceMotion]);

  if (!count) return null;
  const current = items[active];

  const onPointerDown = (event) => {
    dragRef.current = event.clientX;
  };
  const onPointerUp = (event) => {
    if (dragRef.current == null) return;
    const delta = event.clientX - dragRef.current;
    dragRef.current = null;
    if (Math.abs(delta) > 40) go(delta < 0 ? 1 : -1);
  };

  return (
    <section
      aria-labelledby="selected-work-title"
      aria-roledescription="carousel"
      className="relative overflow-hidden py-20 sm:py-28"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Selected work</p>
            <h2 id="selected-work-title" className="fluid-section-title mt-4">
              Writing, <em style={{ color: 'var(--accent-strong)' }}>in print</em>
            </h2>
          </div>
          <p className="font-mono text-xs tracking-[0.2em]" style={{ color: 'var(--text-muted)' }} aria-live="polite">
            {String(active + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
          </p>
        </div>
      </div>

      {/* 3D ring of cards */}
      <div
        className="carousel-stage relative mx-auto mt-10 h-[clamp(15rem,52vw,24rem)] select-none"
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={() => (dragRef.current = null)}
        style={{ touchAction: 'pan-y' }}
      >
        {items.map((item, index) => {
          let offset = index - active;
          if (offset > count / 2) offset -= count;
          if (offset < -count / 2) offset += count;
          const distance = Math.abs(offset);
          const mood = MOODS[index % MOODS.length];
          const isActive = offset === 0;
          return (
            <motion.article
              key={item.id}
              aria-hidden={!isActive}
              initial={false}
              animate={{
                x: `${offset * 62}%`,
                rotateY: offset * -34,
                z: -distance * 220,
                scale: isActive ? 1 : 0.9,
                opacity: distance > 2 ? 0 : 1 - distance * 0.28,
              }}
              transition={reduceMotion ? { duration: 0 } : { type: 'spring', stiffness: 120, damping: 22, mass: 0.9 }}
              className="carousel-card"
              style={{ zIndex: 20 - distance, background: mood.bg, color: mood.ink, pointerEvents: distance > 2 ? 'none' : 'auto' }}
              onClick={() => (isActive ? onNavigate?.('publications') : go(offset))}
            >
              <div className="flex items-start justify-between gap-3">
                <span className="font-mono text-[0.6rem] uppercase tracking-[0.2em]" style={{ color: mood.accent }}>
                  {item.kind}
                </span>
                <span className="font-mono text-[0.6rem] tracking-[0.2em] opacity-70">{item.year}</span>
              </div>
              <h3 className="carousel-card-title">{item.title}</h3>
              <div className="flex flex-wrap items-end justify-between gap-2">
                <p className="line-clamp-2 max-w-[75%] text-[0.7rem] leading-snug opacity-75">{item.venue}</p>
                <span className="font-serif text-4xl leading-none opacity-30" aria-hidden="true">
                  {String(index + 1).padStart(2, '0')}
                </span>
              </div>
            </motion.article>
          );
        })}
        <div aria-hidden="true" className="carousel-floor" />
      </div>

      <div className="mx-auto mt-10 flex max-w-7xl flex-wrap items-end justify-between gap-6 px-4 sm:px-6 lg:px-8">
        <div className="min-w-0 max-w-2xl">
          <p className="font-mono text-[0.65rem] uppercase tracking-[0.22em]" style={{ color: 'var(--text-muted)' }}>
            {current.kind} · {current.year}
            {current.tags.length ? ` · ${current.tags.join(' · ')}` : ''}
          </p>
          <p className="mt-2 line-clamp-2 font-serif text-2xl leading-tight sm:text-3xl">{current.title}</p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" className="round-btn" onClick={() => go(-1)} aria-label="Previous publication">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <button type="button" className="round-btn" onClick={() => go(1)} aria-label="Next publication">
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
          <button type="button" className="pill-cta pill-cta-ghost ms-2" onClick={() => onNavigate?.('publications')}>
            <span>All publications</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}
