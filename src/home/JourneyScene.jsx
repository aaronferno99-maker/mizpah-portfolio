import { useRef, useState } from 'react';
import { motion, useMotionValueEvent, useScroll, useTransform } from 'framer-motion';
import CurvedEdge from './CurvedEdge';
import { journey } from './homeData';

const SWEEP = 270;
const RADIUS = 150;
const LENGTH = 2 * Math.PI * RADIUS;
const point = (degrees, radius) => {
  const angle = ((degrees + 135) * Math.PI) / 180;
  return [200 + Math.cos(angle) * radius, 200 + Math.sin(angle) * radius];
};

export default function JourneyScene({ data, still, onNavigate }) {
  const ref = useRef(null);
  const [active, setActive] = useState(0);
  const steps = journey(data);
  const last = Math.max(1, steps.length - 1);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  const turn = useTransform(scrollYProgress, (value) => (value - 0.04) / 0.92);
  const dash = useTransform(turn, (value) => `${(Math.min(1, Math.max(0, value)) * SWEEP * LENGTH) / 360} ${LENGTH}`);
  const rotate = useTransform(turn, (value) => Math.min(1, Math.max(0, value)) * SWEEP);
  useMotionValueEvent(turn, 'change', (value) =>
    setActive(Math.round(Math.min(1, Math.max(0, value)) * last))
  );
  if (!steps.length) return null;
  const current = steps[Math.min(active, steps.length - 1)];

  return (
    <section
      className="journey-scene"
      ref={ref}
      style={{ '--steps': steps.length }}
      aria-labelledby="journey-title"
    >
      <CurvedEdge color="#a9d0ff" still={still} />
      <div className="journey-stage">
        <div className="journey-dial" aria-hidden="true">
          <svg viewBox="0 0 400 400">
            <circle className="dial-track" cx="200" cy="200" r={RADIUS} strokeDasharray={`${(SWEEP * LENGTH) / 360} ${LENGTH}`} transform="rotate(135 200 200)" />
            <motion.circle className="dial-fill" cx="200" cy="200" r={RADIUS} style={{ strokeDasharray: still ? `${(SWEEP * LENGTH) / 360} ${LENGTH}` : dash }} transform="rotate(135 200 200)" />
            {steps.map((item, index) => {
              const [x1, y1] = point((index / last) * SWEEP, RADIUS + 14);
              const [x2, y2] = point((index / last) * SWEEP, RADIUS + 26);
              return (
                <line key={index} x1={x1} y1={y1} x2={x2} y2={y2} className={index <= active || still ? 'is-past' : ''} />
              );
            })}
            {!still && (
              <motion.g style={{ rotate, originX: '200px', originY: '200px', transformBox: 'view-box' }}>
                <circle className="dial-hand" cx={point(0, RADIUS)[0]} cy={point(0, RADIUS)[1]} r="9" />
              </motion.g>
            )}
          </svg>
          <strong key={current.year}>{still ? steps[steps.length - 1].year : current.year}</strong>
        </div>

        <div className="journey-copy">
          <p className="label">Journey</p>
          <h2 id="journey-title">
            Education and <em>experience</em>
          </h2>
          <ol className="journey-steps">
            {steps.map((item, index) => (
              <li key={`${item.title}-${item.period}`} className={index === active ? 'is-active' : ''}>
                <p className="journey-period">{item.period}</p>
                <h3>{item.title}</h3>
                <p>{item.place}</p>
                <p className="journey-detail">{item.detail}</p>
              </li>
            ))}
          </ol>
          <button type="button" className="text-button" onClick={() => onNavigate('about')}>
            Full background
          </button>
        </div>
      </div>
    </section>
  );
}
