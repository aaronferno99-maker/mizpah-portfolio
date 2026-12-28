import { createContext, useCallback, useContext, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Download, Maximize, Minimize, Search, Volume2, VolumeX, ZoomIn, ZoomOut } from 'lucide-react';
import { playPaperFlip } from './soundEffects';
import { searchPages } from './pdfPages';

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
const FLIP_MS = 0.9;

const HitsContext = createContext({});

function Page({ page, className = '' }) {
  const hits = useContext(HitsContext);
  if (!page) return <div className={`fb-page fb-blank ${className}`} />;
  const boxes = hits[page.index] || [];
  return (
    <div className={`fb-page ${className}`}>
      {page.src ? <img src={page.src} alt="" draggable={false} /> : page.node}
      {boxes.map((b, i) => (
        <mark
          key={i}
          className="fb-hit"
          style={{ left: `${b.x * 100}%`, top: `${b.y * 100}%`, width: `${b.w * 100}%`, height: `${b.h * 100}%` }}
        />
      ))}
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

const ZOOMS = [1, 1.25, 1.5, 2, 2.5, 3];

/**
 * Magazine, Book and Album: a real page curl with shadows that follows the
 * mouse or finger (StPageFlip), sized to fill the space it is given.
 */
function CurlBook({ pages, effect, aspect, stage, zoom, apiRef, onPage, startPage, onFlipStart }) {
  const hostRef = useRef(null);
  const [nodes, setNodes] = useState([]);
  const [current, setCurrent] = useState(startPage);
  const currentRef = useRef(startPage);
  const flipStartRef = useRef(onFlipStart);
  flipStartRef.current = onFlipStart;

  const narrow = stage.w < 760;
  const availH = Math.max(160, stage.h - 72);
  const availW = Math.max(160, stage.w - 40);
  const fitH = Math.min(availH, availW / (narrow ? 1 : 2) / aspect);
  const pageH = Math.round(fitH * zoom);
  const pageW = Math.round(pageH * aspect);
  const count = pages.length;

  useEffect(() => {
    const host = hostRef.current;
    if (!host || !count || pageW < 40) return undefined;
    let cancelled = false;
    let pf = null;
    const block = document.createElement('div');
    block.style.width = `${narrow ? pageW : pageW * 2}px`;
    host.appendChild(block);
    const els = Array.from({ length: count }, (_, i) => {
      const el = document.createElement('div');
      el.className = 'fb-pf-page';
      const cover = i === 0 || i === count - 1;
      if (effect === 'album' || (effect === 'book' && cover)) el.dataset.density = 'hard';
      return el;
    });
    setNodes(els);

    import('page-flip').then(({ PageFlip }) => {
      if (cancelled) return;
      pf = new PageFlip(block, {
        width: pageW,
        height: pageH,
        size: 'fixed',
        autoSize: false,
        usePortrait: narrow,
        showCover: true,
        drawShadow: true,
        maxShadowOpacity: 0.6,
        flippingTime: 900,
        showPageCorners: true,
        mobileScrollSupport: false,
        startPage: Math.min(currentRef.current, count - 1),
      });
      pf.loadFromHTML(els);
      pf.on('flip', (e) => {
        currentRef.current = e.data;
        setCurrent(e.data);
        onPage?.(e.data);
      });
      pf.on('changeState', (e) => {
        if (e.data === 'flipping') flipStartRef.current?.();
      });
      apiRef.current = {
        next: () => pf.flipNext(),
        prev: () => pf.flipPrev(),
        goTo: (i) => {
          const target = Math.max(0, Math.min(count - 1, i));
          const now = pf.getCurrentPageIndex();
          if (Math.abs(target - now) <= 2) pf.flip(target);
          else pf.turnToPage(target);
          if (Math.abs(target - now) > 2) {
            currentRef.current = target;
            setCurrent(target);
          }
        },
      };
    });

    return () => {
      cancelled = true;
      apiRef.current = null;
      try {
        pf?.destroy();
      } catch {
        /* already gone */
      }
      block.remove();
    };
  }, [count, effect, pageW, pageH, narrow, apiRef, onPage]);

  const label =
    current === 0
      ? `Cover · ${count} pages`
      : narrow || current >= count - 1
        ? `Page ${current + 1} of ${count}`
        : `Pages ${current + (current % 2 ? 1 : 0)}–${Math.min(current + (current % 2 ? 2 : 1), count)} of ${count}`;

  return (
    <div className="fb-stage-inner">
      <div className={`fb-curl fb-curl-${effect}`} ref={hostRef} />
      {nodes.map((el, i) => createPortal(<Page page={pages[i]} />, el, `p${i}`))}
      <Controls
        label={label}
        canPrev={current > 0}
        canNext={current < count - (narrow ? 1 : 2)}
        onPrev={() => apiRef.current?.prev()}
        onNext={() => apiRef.current?.next()}
      />
    </div>
  );
}

function SearchBox({ query, setQuery, results, onPick }) {
  const [open, setOpen] = useState(false);
  const boxRef = useRef(null);
  useEffect(() => {
    const onDown = (e) => {
      if (!boxRef.current?.contains(e.target)) setOpen(false);
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, []);
  const q = query.trim();
  return (
    <div className="fb-search" ref={boxRef}>
      <Search className="fb-search-icon h-4 w-4" aria-hidden="true" />
      <input
        type="search"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && results.length) {
            onPick(results[0].index);
            setOpen(false);
          }
          if (e.key === 'Escape') setOpen(false);
        }}
        placeholder="Search words in this book"
        aria-label="Search words in this book"
      />
      {open && q.length >= 2 && (
        <div className="fb-results" role="listbox">
          <p className="fb-results-head">
            {results.length ? `${results.length}${results.length >= 200 ? '+' : ''} match${results.length === 1 ? '' : 'es'}` : 'No matches'}
          </p>
          {results.map((r, i) => (
            <button
              key={`${r.index}-${i}`}
              type="button"
              role="option"
              aria-selected="false"
              className="fb-result"
              onClick={() => {
                onPick(r.index);
                setOpen(false);
              }}
            >
              <span className="fb-result-page">p. {r.index + 1}</span>
              <span className="fb-result-text">{r.snippet}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * A flipbook with a chosen page effect, word search, zoom, page sound,
 * full screen and optional download. pages: [{ src, words? } | { node }]
 * `fill` makes it take all the height of its parent.
 */
export default function FlipbookViewer({ pages, effect = 'magazine', aspect = 0.707, downloadUrl, downloadName, loading, fill = false }) {
  const wrapRef = useRef(null);
  const stageRef = useRef(null);
  const apiRef = useRef(null);
  const [position, setPosition] = useState(0);
  const [soundOn, setSoundOn] = useState(true);
  const [isFull, setIsFull] = useState(false);
  const [zoomIdx, setZoomIdx] = useState(0);
  const [query, setQuery] = useState('');
  const [stage, setStage] = useState({ w: 0, h: 0 });
  const deferredQuery = useDeferredValue(query);
  const soundRef = useRef(soundOn);
  soundRef.current = soundOn;

  useEffect(() => setPosition(0), [effect]);
  useEffect(() => {
    const onFs = () => setIsFull(document.fullscreenElement === wrapRef.current);
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return undefined;
    let raf = 0;
    const ro = new ResizeObserver(([entry]) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const { width, height } = entry.contentRect;
        setStage((prev) => (Math.abs(prev.w - width) > 4 || Math.abs(prev.h - height) > 4 ? { w: width, h: height } : prev));
      });
    });
    ro.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, []);

  const loaded = !loading;
  const zoom = ZOOMS[zoomIdx];
  const canSearch = pages.some((p) => p.words?.length);
  const search = useMemo(() => searchPages(pages, deferredQuery), [pages, deferredQuery]);
  const numbered = useMemo(() => pages.map((p, index) => ({ ...p, index })), [pages]);
  const useCurl = SPREAD_EFFECTS.includes(effect);
  const playTurn = () => soundRef.current && playPaperFlip();
  const onPage = useCallback((i) => setPosition(i), []);

  const goToPage = (i) => {
    if (useCurl) {
      apiRef.current?.goTo(i);
    } else {
      setPosition(i);
      playTurn();
    }
  };

  const toggleFull = () => {
    if (document.fullscreenElement) document.exitFullscreen?.();
    else wrapRef.current?.requestFullscreen?.();
  };

  return (
    <HitsContext.Provider value={search.boxes}>
      <div ref={wrapRef} className={`fb-wrap ${fill ? 'is-fill' : ''} ${isFull ? 'is-full' : ''}`}>
        <div className="fb-bar">
          {canSearch ? <SearchBox query={query} setQuery={setQuery} results={search.results} onPick={goToPage} /> : <span />}
          <div className="fb-toolbar">
            <button type="button" onClick={() => setZoomIdx((z) => Math.max(0, z - 1))} disabled={zoomIdx === 0} className="fb-tool" aria-label="Zoom out" title="Zoom out">
              <ZoomOut className="h-5 w-5" aria-hidden="true" />
            </button>
            <button type="button" onClick={() => setZoomIdx(0)} className="fb-zoom-label" title="Fit to screen" aria-label="Fit to screen">
              {Math.round(zoom * 100)}%
            </button>
            <button type="button" onClick={() => setZoomIdx((z) => Math.min(ZOOMS.length - 1, z + 1))} disabled={zoomIdx === ZOOMS.length - 1} className="fb-tool" aria-label="Zoom in" title="Zoom in">
              <ZoomIn className="h-5 w-5" aria-hidden="true" />
            </button>
            <span className="fb-tool-sep" aria-hidden="true" />
            {downloadUrl && (
              <a href={downloadUrl} download={downloadName || true} className="fb-tool" aria-label="Download PDF" title="Download">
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
        </div>

        <div ref={stageRef} className={`fb-stage ${zoom > 1 ? 'is-zoomed' : ''}`} style={{ '--fb-h': `${Math.max(160, stage.h - 72)}px` }}>
          {!pages.length || (useCurl && !loaded) ? (
            <p className="fb-loading">
              {loading ? `Preparing pages… ${pages.length ? `(${pages.length} ready)` : ''}` : 'No pages to show yet.'}
            </p>
          ) : stage.w === 0 ? null : useCurl ? (
            <CurlBook
              key={effect}
              pages={numbered}
              effect={effect}
              aspect={aspect}
              stage={stage}
              zoom={zoom}
              apiRef={apiRef}
              onPage={onPage}
              startPage={position}
              onFlipStart={playTurn}
            />
          ) : (
            <div className="fb-zoomable" style={{ zoom }}>
              <SingleBook key={effect} pages={numbered} effect={effect} aspect={aspect} position={position} setPosition={setPosition} onTurn={playTurn} />
            </div>
          )}
          {loading && pages.length > 0 && !useCurl && <p className="fb-loading-small">Loading more pages…</p>}
        </div>
      </div>
    </HitsContext.Provider>
  );
}
