import { useEffect, useRef, useState } from 'react';
import {
  animate,
  motion,
  useInView,
  useMotionTemplate,
  useReducedMotion,
  useScroll,
  useTransform,
} from 'framer-motion';
import { getHighlights } from './homeData';

function CountUp({ value, suffix }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount: 0.6 });
  const reduceMotion = useReducedMotion();
  const [shown, setShown] = useState(reduceMotion ? value : 0);

  useEffect(() => {
    if (!inView || reduceMotion) {
      setShown(value);
      return undefined;
    }
    const controls = animate(0, value, {
      duration: 1.4,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (latest) => setShown(Math.round(latest)),
    });
    return () => controls.stop();
  }, [inView, reduceMotion, value]);

  return (
    <span ref={ref}>
      {shown.toLocaleString('en-IN')}
      {suffix}
    </span>
  );
}

// Where each stat sits around the arch, and where its connector line points
const CORNERS = [
  { box: 'left-0 top-0 sm:top-[8%] text-left', line: 'M 0 0 C 40 0, 60 30, 100 60' },
  { box: 'right-0 top-0 sm:top-[8%] text-right', line: 'M 100 0 C 60 0, 40 30, 0 60' },
  { box: 'left-0 bottom-0 sm:bottom-[10%] text-left', line: 'M 0 60 C 40 60, 60 30, 100 0' },
  { box: 'right-0 bottom-0 sm:bottom-[10%] text-right', line: 'M 100 60 C 60 60, 40 30, 0 0' },
];

function useIsSmall() {
  const query = '(max-width: 639px)';
  const [small, setSmall] = useState(() => typeof window !== 'undefined' && window.matchMedia(query).matches);
  useEffect(() => {
    const media = window.matchMedia(query);
    const onChange = () => setSmall(media.matches);
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);
  return small;
}

export default function ImpactArch(props) {
  const small = useIsSmall();
  return <ImpactArchStage key={small ? 'small' : 'wide'} small={small} {...props} />;
}

function ImpactArchStage({ data, small }) {
  const profile = data?.profile || {};
  const stats = getHighlights(data);
  const trackRef = useRef(null);
  const reduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: trackRef, offset: ['start end', 'end end'] });

  // The panel rises from the bottom, then closes into an arch while the stats arrive around it
  const p = reduceMotion ? null : scrollYProgress;
  const rise = useTransform(scrollYProgress, [0, 0.35], ['60%', '0%']);
  const finalWidth = small ? '64%' : '34%';
  const finalHeight = small ? '58%' : '78%';
  const width = useTransform(scrollYProgress, [0.35, 0.7], ['100%', finalWidth]);
  const height = useTransform(scrollYProgress, [0.35, 0.7], ['100%', finalHeight]);
  const radius = useTransform(scrollYProgress, [0.35, 0.7], [28, 600]);
  const bottomRadius = useTransform(scrollYProgress, [0.35, 0.7], [0, 28]);
  const tilt = useTransform(scrollYProgress, [0, 0.35], [14, 0]);
  // Function form keeps this a plain JS value (no native scroll-timeline shortcut)
  const statsOpacity = useTransform(scrollYProgress, (v) => Math.min(1, Math.max(0, (v - 0.62) / 0.2)));
  const statsShift = useTransform(scrollYProgress, [0.62, 0.82], [30, 0]);
  const borderRadius = useMotionTemplate`${radius}px ${radius}px ${bottomRadius}px ${bottomRadius}px`;

  return (
    <section aria-labelledby="impact-title" className="relative">
      <div ref={trackRef} className={reduceMotion ? '' : 'h-[260vh]'}>
        <div
          className={
            reduceMotion
              ? 'relative flex min-h-[90svh] items-center justify-center overflow-hidden py-16'
              : 'sticky top-0 flex h-[100svh] items-center justify-center overflow-hidden'
          }
          style={{ perspective: 1400 }}
        >
          <div className="relative mx-auto h-[86%] w-full max-w-7xl px-4 sm:px-6 lg:px-8">
            {/* Stats around the arch */}
            <motion.ul
              style={p ? { opacity: statsOpacity, y: statsShift } : undefined}
              className="absolute inset-x-4 inset-y-0 sm:inset-x-6 lg:inset-x-8"
              aria-label="Highlights"
            >
              {stats.map((stat, idx) => {
                const corner = CORNERS[idx % CORNERS.length];
                return (
                  <li key={stat.label} className={`absolute w-[46%] sm:w-[30%] ${corner.box}`}>
                    <p className="font-serif text-4xl leading-none sm:text-6xl lg:text-7xl">
                      <CountUp value={stat.value} suffix={stat.suffix} />
                    </p>
                    <p className="mt-2 font-mono text-[0.6rem] uppercase tracking-[0.18em] sm:text-[0.68rem]" style={{ color: 'var(--text-secondary)' }}>
                      {stat.label}
                    </p>
                    <p className="mt-1 hidden text-xs sm:block" style={{ color: 'var(--text-muted)' }}>
                      {stat.detail}
                    </p>
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 100 60"
                      className={`mt-3 hidden h-10 w-24 lg:block ${idx % 2 ? 'ms-auto' : ''}`}
                      fill="none"
                    >
                      <path d={corner.line} stroke="currentColor" strokeOpacity="0.35" strokeWidth="1" />
                    </svg>
                  </li>
                );
              })}
            </motion.ul>

            {/* Rising panel that becomes the arch */}
            <div className={`absolute inset-0 flex justify-center ${small ? 'items-center' : 'items-end'}`} style={{ transformStyle: 'preserve-3d' }}>
              <motion.div
                style={
                  p
                    ? { y: rise, width, height, borderRadius, rotateX: tilt }
                    : { width: finalWidth, height: finalHeight, borderRadius: '600px 600px 28px 28px' }
                }
                className="impact-arch relative flex max-w-full sm:min-w-[260px] flex-col items-center justify-center overflow-hidden px-6 text-center"
              >
                <p className="font-mono text-[0.62rem] uppercase tracking-[0.25em]" style={{ color: 'rgb(10 15 34 / 0.65)' }}>
                  At a glance
                </p>
                <h2 id="impact-title" className="mt-3 font-serif text-[1.65rem] leading-[1.02] sm:text-5xl" style={{ color: '#0a0f22' }}>
                  Scholarship that earns <em>real results</em>
                </h2>
                <p className="mt-4 max-w-[18rem] text-xs leading-relaxed sm:text-sm" style={{ color: 'rgb(10 15 34 / 0.72)' }}>
                  {profile.institution}
                </p>
                <p className="signature mt-3" style={{ color: '#0a0f22', fontSize: '2.2rem' }} aria-hidden="true">
                  {(profile.name || '').split(' ')[0]}
                </p>
              </motion.div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
