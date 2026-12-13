import { useEffect, useMemo, useRef, useState } from 'react';
import { useInView, useReducedMotion } from 'framer-motion';

const TONES = ['navy', 'blue', 'sky'];

function buildLabels(data) {
  const profile = data?.profile || {};
  const tags = [
    ...(data?.journalArticles || []),
    ...(data?.proceedingsChapters || []),
    ...(data?.icssrAndCreative || []),
  ].flatMap((item) => item.tags || []);
  const exams = (data?.qualifyingExams || []).map((exam) => exam.exam || exam.name || exam.title);
  const seen = new Set();
  return [
    ...(profile.researchInterests || []),
    ...tags,
    ...exams,
    ...(profile.languages || []),
  ]
    .filter((label) => {
      const key = String(label || '').trim().toLowerCase();
      if (!key || key.length > 48 || seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, 22);
}

function radiusFor(label, scale) {
  return Math.round(Math.min(78, Math.max(36, Math.sqrt(label.length) * 12)) * scale);
}

// A small circle-packing simulation: bubbles drop in, settle into a pile, and can be thrown around
function useBubbles(containerRef, labels, running) {
  const [, setFrame] = useState(0);
  const bodies = useRef([]);
  const drag = useRef(null);

  useEffect(() => {
    const box = containerRef.current;
    if (!box) return undefined;
    const { width, height } = box.getBoundingClientRect();
    const scale = width < 640 ? 0.68 : 1;
    bodies.current = labels.map((label, i) => {
      const r = radiusFor(label, scale);
      return {
        label,
        r,
        tone: TONES[i % TONES.length],
        x: r + Math.random() * Math.max(1, width - 2 * r),
        y: -r - Math.random() * height * 1.2,
        vx: (Math.random() - 0.5) * 4,
        vy: 0,
      };
    });
    setFrame((f) => f + 1);
  }, [containerRef, labels]);

  useEffect(() => {
    if (!running) return undefined;
    const box = containerRef.current;
    let raf = 0;
    let still = 0;

    const step = () => {
      const { width, height } = box.getBoundingClientRect();
      const list = bodies.current;
      let energy = 0;

      for (const b of list) {
        if (drag.current?.body === b) continue;
        b.vy += 0.45;
        b.vx *= 0.99;
        b.vy *= 0.99;
        b.x += b.vx;
        b.y += b.vy;
        if (b.x < b.r) { b.x = b.r; b.vx *= -0.5; }
        if (b.x > width - b.r) { b.x = width - b.r; b.vx *= -0.5; }
        if (b.y > height - b.r) { b.y = height - b.r; b.vy *= -0.35; b.vx *= 0.92; }
      }

      // Push overlapping bubbles apart, a few passes for a stable pile
      for (let pass = 0; pass < 3; pass += 1) {
        for (let i = 0; i < list.length; i += 1) {
          for (let j = i + 1; j < list.length; j += 1) {
            const a = list[i];
            const c = list[j];
            const dx = c.x - a.x;
            const dy = c.y - a.y;
            const dist = Math.hypot(dx, dy) || 0.01;
            const overlap = a.r + c.r + 2 - dist;
            if (overlap > 0) {
              const nx = dx / dist;
              const ny = dy / dist;
              const aFixed = drag.current?.body === a;
              const cFixed = drag.current?.body === c;
              const share = aFixed ? 0 : cFixed ? 1 : 0.5;
              a.x -= nx * overlap * share;
              a.y -= ny * overlap * share;
              c.x += nx * overlap * (1 - share);
              c.y += ny * overlap * (1 - share);
              const rel = (c.vx - a.vx) * nx + (c.vy - a.vy) * ny;
              if (rel < 0) {
                const impulse = rel * 0.6;
                if (!aFixed) { a.vx += nx * impulse; a.vy += ny * impulse; }
                if (!cFixed) { c.vx -= nx * impulse; c.vy -= ny * impulse; }
              }
            }
          }
        }
      }

      for (const b of list) energy += Math.abs(b.vx) + Math.abs(b.vy);
      still = energy < list.length * 0.08 && !drag.current ? still + 1 : 0;
      setFrame((f) => f + 1);
      // Rest once the pile has settled; a drag wakes it again
      if (still < 90) raf = requestAnimationFrame(step);
      else raf = 0;
    };

    const wake = () => {
      if (!raf) {
        still = 0;
        raf = requestAnimationFrame(step);
      }
    };
    box.addEventListener('pointerdown', wake);
    raf = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(raf);
      box.removeEventListener('pointerdown', wake);
    };
  }, [containerRef, running]);

  const startDrag = (event, body) => {
    const rect = containerRef.current.getBoundingClientRect();
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { body, lastX: event.clientX - rect.left, lastY: event.clientY - rect.top };
  };
  const moveDrag = (event) => {
    const d = drag.current;
    if (!d) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    d.body.vx = x - d.lastX;
    d.body.vy = y - d.lastY;
    d.body.x = Math.min(rect.width - d.body.r, Math.max(d.body.r, x));
    d.body.y = Math.min(rect.height - d.body.r, Math.max(d.body.r, y));
    d.lastX = x;
    d.lastY = y;
  };
  const endDrag = () => {
    drag.current = null;
  };

  return { bodies: bodies.current, startDrag, moveDrag, endDrag };
}

export default function ResearchStack({ data }) {
  const labels = useMemo(() => buildLabels(data), [data]);
  const boxRef = useRef(null);
  const inView = useInView(boxRef, { once: true, amount: 0.35 });
  const reduceMotion = useReducedMotion();
  const { bodies, startDrag, moveDrag, endDrag } = useBubbles(boxRef, labels, inView && !reduceMotion);

  return (
    <section aria-labelledby="stack-title" className="px-3 py-10 sm:px-6 sm:py-16">
      <div className="stack-panel mx-auto max-w-7xl">
        <div className="flex flex-wrap items-start justify-between gap-6 px-5 pt-8 sm:px-10 sm:pt-12">
          <div>
            <p className="eyebrow stack-eyebrow">Research areas</p>
            <h2 id="stack-title" className="stack-title mt-4">
              The research, <em>in your hands</em>
            </h2>
          </div>
          <p className="max-w-[16rem] font-mono text-[0.62rem] uppercase leading-relaxed tracking-[0.18em]" style={{ color: 'rgb(18 26 51 / 0.55)' }}>
            {reduceMotion ? 'Interests, forums and recognitions' : 'Drag and throw the bubbles'}
          </p>
        </div>

        {reduceMotion ? (
          <ul className="flex flex-wrap gap-2 px-5 pb-10 pt-8 sm:px-10" aria-label="Research areas">
            {labels.map((label, i) => (
              <li key={label} className={`stack-bubble-static tone-${TONES[i % TONES.length]}`}>
                {label}
              </li>
            ))}
          </ul>
        ) : (
          <div ref={boxRef} className="relative h-[26rem] touch-none overflow-hidden sm:h-[30rem]" onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={endDrag}>
            <ul aria-label="Research areas" className="m-0 list-none p-0">
              {bodies.map((b) => (
                <li
                  key={b.label}
                  className={`stack-bubble tone-${b.tone}`}
                  onPointerDown={(event) => startDrag(event, b)}
                  style={{
                    width: b.r * 2,
                    height: b.r * 2,
                    transform: `translate3d(${b.x - b.r}px, ${b.y - b.r}px, 0)`,
                    fontSize: Math.max(9, Math.min(12.5, b.r / 5.2)),
                  }}
                >
                  <span>{b.label}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
