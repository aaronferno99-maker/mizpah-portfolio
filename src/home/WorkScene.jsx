import { useEffect, useRef, useState } from 'react';
import { useMotionValueEvent, useScroll } from 'framer-motion';
import { publicationTotal, selectedWork, shortTitle } from './homeData';
import { safeUrl } from '../utils/imageUpload';

const TONES = ['ink', 'cream', 'red', 'blue', 'ochre', 'sky', 'forest', 'plum'];
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function Cover({ work, tone, layout }) {
  return (
    <div className={`cover work-cover tone-${tone} layout-${layout}`}>
      <span className="cover-year">{work.year}</span>
      <span className="cover-title">{shortTitle(work.title)}</span>
      <span className="cover-author">{work.authors}</span>
    </div>
  );
}

export default function WorkScene({ data, still, onNavigate }) {
  const ref = useRef(null);
  const cardsRef = useRef([]);
  const [active, setActive] = useState(0);
  const works = selectedWork(data);
  const last = works.length - 1;
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });

  const place = (progress) => {
    const position = clamp((progress - 0.04) / 0.9, 0, 1) * last;
    cardsRef.current.forEach((card, index) => {
      if (!card) return;
      const offset = index - position;
      const side = clamp(offset, -1, 1);
      const away = Math.abs(offset);
      card.style.transform = `translate(-50%, 0) translateX(${side * 74 + (offset - side) * 46}%) translateZ(${-Math.min(away, 1) * 140}px) rotateY(${-side * 34}deg)`;
      card.style.opacity = away > 2.6 ? 0 : 1;
      card.style.zIndex = String(20 - Math.round(away * 2));
    });
    setActive(Math.round(position));
  };
  useMotionValueEvent(scrollYProgress, 'change', (value) => !still && place(value));
  useEffect(() => {
    if (!still) place(scrollYProgress.get());
    // Positions only depend on how many covers there are
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [last, still]);

  if (!works.length) return null;
  const work = works[Math.min(active, last)];

  return (
    <section
      className="work-scene"
      ref={ref}
      style={{ '--steps': works.length }}
      aria-labelledby="work-title"
    >
      <div className="work-stage">
        <header className="scene-bar">
          <h2 className="label" id="work-title">
            Selected work
          </h2>
          {!still && (
            <span className="work-count" aria-hidden="true">
              {String(active + 1).padStart(2, '0')}
              <i> / {String(works.length).padStart(2, '0')}</i>
            </span>
          )}
        </header>

        <div className="work-floor" aria-hidden="true" />
        <ul className="work-cards">
          {works.map((item, index) => (
            <li key={item.id} ref={(node) => (cardsRef.current[index] = node)}>
              <Cover work={item} tone={TONES[index % TONES.length]} layout={index % 3} />
              <div className="work-reflection" aria-hidden="true">
                <Cover work={item} tone={TONES[index % TONES.length]} layout={index % 3} />
              </div>
            </li>
          ))}
        </ul>

        <footer className="work-caption">
          <div key={work.id} className="work-caption-text">
            <p className="label">{work.tags?.[0] || 'Publication'}</p>
            <p className="work-name">{shortTitle(work.title)}</p>
          </div>
          <div className="work-more">
            <p>{work.venue}</p>
            <div>
              {/^https?:/.test(work.doi || '') && (
                <a href={safeUrl(work.doi)} target="_blank" rel="noopener noreferrer" className="text-button">
                  Read this paper
                </a>
              )}
              <button type="button" className="text-button" onClick={() => onNavigate('publications')}>
                All {publicationTotal(data)} publications
              </button>
            </div>
          </div>
        </footer>
      </div>
    </section>
  );
}
