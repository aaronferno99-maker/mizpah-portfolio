import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Download, Maximize, Minimize, Volume2, VolumeX } from 'lucide-react';
import { playPageTurn } from './soundEffects';

export const PAGE_EFFECTS = [
  { id: 'magazine', label: 'Magazine' },
  { id: 'book', label: 'Book' },
  { id: 'album', label: 'Album' },
  { id: 'notebook', label: 'Notebook' },
  { id: 'slider', label: 'Slider' },
  { id: 'cards', label: 'Cards' },
  { id: 'coverflow', label: 'Coverflow' },
  { id: 'onepage', label: 'One page' },
];

const SPREAD_EFFECTS = ['magazine', 'book', 'album'];
const FLIP_MS = 0.75;

function Page({ page, className = '' }) {
  if (!page) return <div className={`fb-page fb-blank ${className}`} />;
  return (
    <div className={`fb-page ${className}`}>
      {page.src ? <img src={page.src} alt="" draggable={false} /> : page.node}
    </div>
  );
}

function useNarrow() {
  const [narrow, setNarrow] = useState(() => window.matchMedia('(max-width: 760px)').matches);
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 760px)');
    const onChange = () => setNarrow(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  return narrow;
}

/** Two-page spread with a page that turns over the spine (Magazine, Book, Album). */
function SpreadBook({ pages, effect, aspect, position, setPosition, onTurn }) {
  // Spread 0 is the cover on its own, then pages 1-2, 3-4 ...
  const spreads = [[null, pages[0]]];
  for (let i = 1; i < pages.length; i += 2) spreads.push([pages[i], pages[i + 1] || null]);
  const spread = Math.min(Math.floor((position + 1) / 2), spreads.length - 1);
  const [flip, setFlip] = useState(null);

  const go = (dir) => {
    if (flip) return;
    const next = spread + dir;
    if (next < 0 || next >= spreads.length) return;
    onTurn();
    setFlip({ dir, next });
  };

  const done = () => {
    setPosition(flip.next === 0 ? 0 : flip.next * 2 - 1);
    setFlip(null);
  };

  const cur = spreads[spread];
  const target = flip ? spreads[flip.next] : cur;
  const staticLeft = flip?.dir === -1 ? target[0] : cur[0];
  const staticRight = flip?.dir === 1 ? target[1] : cur[1];

  return (
    <div className="fb-stage-inner">
      <div className={`fb-spread fb-${effect}`} style={{ '--ar': aspect * 2 }}>
        <button type="button" className="fb-half fb-left" onClick={() => go(-1)} aria-label="Previous page">
          <Page page={staticLeft} />
        </button>
        <button type="button" className="fb-half fb-right" onClick={() => go(1)} aria-label="Next page">
          <Page page={staticRight} />
        </button>
        <div className="fb-spine" aria-hidden="true" />
        {flip && (
          <motion.div
            className={`fb-leaf ${flip.dir === 1 ? 'fb-leaf-right' : 'fb-leaf-left'}`}
            initial={{ rotateY: 0 }}
            animate={{ rotateY: flip.dir === 1 ? -180 : 180 }}
            transition={{ duration: FLIP_MS, ease: [0.45, 0.05, 0.35, 1] }}
            onAnimationComplete={done}
          >
            <Page page={flip.dir === 1 ? cur[1] : cur[0]} className="fb-face fb-face-front" />
            <Page page={flip.dir === 1 ? target[0] : target[1]} className="fb-face fb-face-back" />
          </motion.div>
        )}
      </div>
      <Controls
        label={spread === 0 ? 'Cover' : `${spread * 2}–${Math.min(spread * 2 + 1, pages.length)} of ${pages.length}`}
        canPrev={spread > 0}
        canNext={spread < spreads.length - 1}
        onPrev={() => go(-1)}
        onNext={() => go(1)}
      />
    </div>
  );
}

/** Single pages: Notebook, Slider, Cards, Coverflow and One page. */
function SingleBook({ pages, effect, aspect, position, setPosition, onTurn }) {
  const [dir, setDir] = useState(1);
  const [flip, setFlip] = useState(null);
  const total = pages.length;

  const go = (step) => {
    const next = position + step;
    if (next < 0 || next >= total || flip) return;
    onTurn();
    setDir(step);
    if (effect === 'onepage' || effect === 'notebook') setFlip({ from: position, to: next, step });
    else setPosition(next);
  };

  const pageStyle = { '--ar': aspect };
  let body;

  if (effect === 'coverflow') {
    body = (
      <div className="fb-coverflow" style={{ '--ar': aspect, '--cf-ar': Math.max(aspect * 2.6, 1.6) }}>
        {pages.map((page, i) => {
          const offset = i - position;
          if (Math.abs(offset) > 3) return null;
          return (
            <motion.button
              type="button"
              key={i}
              className="fb-cf-item"
              style={{ zIndex: 10 - Math.abs(offset) }}
              animate={{
                x: `${offset * 58}%`,
                rotateY: offset === 0 ? 0 : offset > 0 ? -48 : 48,
                scale: offset === 0 ? 1 : 0.82,
                opacity: Math.abs(offset) === 3 ? 0 : 1,
              }}
              transition={{ type: 'spring', stiffness: 160, damping: 22 }}
              onClick={() => offset !== 0 && go(offset > 0 ? 1 : -1)}
              aria-label={`Page ${i + 1}`}
            >
              <Page page={page} />
            </motion.button>
          );
        })}
      </div>
    );
  } else if (effect === 'cards') {
    body = (
      <div className="fb-single" style={pageStyle}>
        {[2, 1].map((depth) =>
          pages[position + depth] ? (
            <div key={`d${depth}`} className="fb-card-behind" style={{ transform: `translate(${depth * 10}px, ${depth * 10}px) rotate(${depth * 2}deg)` }}>
              <Page page={pages[position + depth]} />
            </div>
          ) : null
        )}
        <AnimatePresence initial={false} custom={dir}>
          <motion.div
            key={position}
            className="fb-card"
            custom={dir}
            initial={(d) => (d > 0 ? { opacity: 0, scale: 0.96 } : { x: '-120%', rotate: -14, opacity: 0 })}
            animate={{ x: 0, rotate: 0, opacity: 1, scale: 1 }}
            exit={(d) => (d > 0 ? { x: '-120%', rotate: -14, opacity: 0 } : { opacity: 0, scale: 0.96 })}
            transition={{ duration: 0.5, ease: [0.3, 0.7, 0.2, 1] }}
          >
            <button type="button" className="fb-fill" onClick={() => go(1)} aria-label="Next page">
              <Page page={pages[position]} />
            </button>
          </motion.div>
        </AnimatePresence>
      </div>
    );
  } else if (effect === 'slider') {
    body = (
      <div className="fb-single fb-clip" style={pageStyle}>
        <AnimatePresence initial={false} custom={dir}>
          <motion.div
            key={position}
            className="fb-fill-abs"
            custom={dir}
            initial={(d) => ({ x: d > 0 ? '100%' : '-100%' })}
            animate={{ x: 0 }}
            exit={(d) => ({ x: d > 0 ? '-100%' : '100%' })}
            transition={{ duration: 0.45, ease: [0.3, 0.7, 0.2, 1] }}
          >
            <Page page={pages[position]} />
          </motion.div>
        </AnimatePresence>
        <button type="button" className="fb-half-hit fb-left" onClick={() => go(-1)} aria-label="Previous page" />
        <button type="button" className="fb-half-hit fb-right" onClick={() => go(1)} aria-label="Next page" />
      </div>
    );
  } else {
    // One page and Notebook: the page turns over, showing the next one underneath
    const notebook = effect === 'notebook';
    const under = flip ? pages[flip.step > 0 ? flip.to : flip.from] : pages[position];
    const leafPage = flip ? pages[flip.step > 0 ? flip.from : flip.to] : null;
    const angle = notebook ? { rotateX: 175 } : { rotateY: -175 };
    const flat = notebook ? { rotateX: 0 } : { rotateY: 0 };
    body = (
      <div className={`fb-single ${notebook ? 'fb-notebook' : 'fb-onepage'}`} style={pageStyle}>
        {notebook && <div className="fb-rings" aria-hidden="true" />}
        <Page page={under} />
        {flip && (
          <motion.div
            className={`fb-leaf-single ${notebook ? 'fb-origin-top' : 'fb-origin-left'}`}
            initial={flip.step > 0 ? flat : angle}
            animate={flip.step > 0 ? angle : flat}
            transition={{ duration: FLIP_MS, ease: [0.45, 0.05, 0.35, 1] }}
            onAnimationComplete={() => {
              setPosition(flip.to);
              setFlip(null);
            }}
          >
            <Page page={leafPage} className="fb-face fb-face-front" />
            <div className="fb-face fb-face-back fb-paper-back" />
          </motion.div>
        )}
        <button type="button" className="fb-half-hit fb-left" onClick={() => go(-1)} aria-label="Previous page" />
        <button type="button" className="fb-half-hit fb-right" onClick={() => go(1)} aria-label="Next page" />
      </div>
    );
  }

  return (
    <div className="fb-stage-inner">
      {body}
      <Controls
        label={`${position + 1} of ${total}`}
        canPrev={position > 0}
        canNext={position < total - 1}
        onPrev={() => go(-1)}
        onNext={() => go(1)}
      />
    </div>
  );
}

function Controls({ label, canPrev, canNext, onPrev, onNext }) {
  return (
    <div className="fb-controls">
      <button type="button" onClick={onPrev} disabled={!canPrev} aria-label="Previous page" className="fb-arrow">
        <ChevronLeft className="h-5 w-5" aria-hidden="true" />
      </button>
      <span className="fb-count" aria-live="polite">{label}</span>
      <button type="button" onClick={onNext} disabled={!canNext} aria-label="Next page" className="fb-arrow">
        <ChevronRight className="h-5 w-5" aria-hidden="true" />
      </button>
    </div>
  );
}

/**
 * A flipbook with a chosen page effect, sound, full screen and optional download.
 * pages: [{ src } | { node }]
 */
export default function FlipbookViewer({ pages, effect = 'magazine', aspect = 0.707, downloadUrl, loading }) {
  const wrapRef = useRef(null);
  const [position, setPosition] = useState(0);
  const [soundOn, setSoundOn] = useState(true);
  const [isFull, setIsFull] = useState(false);
  const narrow = useNarrow();

  useEffect(() => setPosition(0), [effect]);
  useEffect(() => {
    const onFs = () => setIsFull(document.fullscreenElement === wrapRef.current);
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  const useSpread = SPREAD_EFFECTS.includes(effect) && !narrow;
  const shownEffect = SPREAD_EFFECTS.includes(effect) && narrow ? 'onepage' : effect;
  const onTurn = () => soundOn && playPageTurn();

  const toggleFull = () => {
    if (document.fullscreenElement) document.exitFullscreen?.();
    else wrapRef.current?.requestFullscreen?.();
  };

  return (
    <div ref={wrapRef} className={`fb-wrap ${isFull ? 'is-full' : ''}`}>
      <div className="fb-toolbar">
        {downloadUrl && (
          <a href={downloadUrl} download className="fb-tool" aria-label="Download PDF" title="Download">
            <Download className="h-5 w-5" aria-hidden="true" />
          </a>
        )}
        <button type="button" onClick={toggleFull} className="fb-tool" aria-label={isFull ? 'Leave full screen' : 'Full screen'} title="Full screen">
          {isFull ? <Minimize className="h-5 w-5" aria-hidden="true" /> : <Maximize className="h-5 w-5" aria-hidden="true" />}
        </button>
        <button type="button" onClick={() => setSoundOn((s) => !s)} className="fb-tool" aria-label={soundOn ? 'Turn page sound off' : 'Turn page sound on'} title="Sound">
          {soundOn ? <Volume2 className="h-5 w-5" aria-hidden="true" /> : <VolumeX className="h-5 w-5" aria-hidden="true" />}
        </button>
      </div>

      {!pages.length ? (
        <p className="fb-loading">{loading ? 'Preparing pages…' : 'No pages to show yet.'}</p>
      ) : useSpread ? (
        <SpreadBook key={effect} pages={pages} effect={effect} aspect={aspect} position={position} setPosition={setPosition} onTurn={onTurn} />
      ) : (
        <SingleBook key={shownEffect} pages={pages} effect={shownEffect} aspect={aspect} position={position} setPosition={setPosition} onTurn={onTurn} />
      )}
      {loading && pages.length > 0 && <p className="fb-loading-small">Loading more pages…</p>}
    </div>
  );
}
