import { useRef } from 'react';
import { motion, transform, useMotionTemplate, useScroll, useTransform } from 'framer-motion';
import { headlineStats } from './homeData';

const STATEMENT = [
  ['a scholar of English reading the'],
  ['land and memory', true],
  ['of South Tamil Nadu, from the black soil fields to the pearl coast.'],
];

// Passing a function keeps every fade on the same clock as the arch; plain ranges are handed to the
// browser's own scroll timeline, which fell out of step with the pinned stage
const useRamp = (value, input, output) => useTransform(value, transform(input, output));

function Word({ progress, start, children, emphasis }) {
  const opacity = useRamp(progress, [start, start + 0.05], [0.16, 1]);
  return (
    <motion.span style={{ opacity }} className={emphasis ? 'is-emphasis' : undefined}>
      {children}{' '}
    </motion.span>
  );
}

function Statement({ name, progress, still }) {
  const words = [[`I'm ${name},`], ...STATEMENT].flatMap(([text, emphasis]) =>
    text.split(' ').map((word) => ({ word, emphasis }))
  );
  return (
    <h2 className="about-statement">
      {words.map(({ word, emphasis }, index) =>
        still ? (
          <span key={index} className={emphasis ? 'is-emphasis' : undefined}>
            {word}{' '}
          </span>
        ) : (
          <Word
            key={index}
            progress={progress}
            start={0.68 + (index / words.length) * 0.16}
            emphasis={emphasis}
          >
            {word}
          </Word>
        )
      )}
    </h2>
  );
}

export default function IntroScene({ data, portrait, still, onNavigate }) {
  const ref = useRef(null);
  const { scrollYProgress: progress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  // 0 fills the screen, 1 is the small arch in the middle
  const arch = useRamp(progress, [0.08, 0.28, 0.52, 0.68], [0, 1, 1, 0]);
  const clipPath = useMotionTemplate`inset(calc(${arch} * var(--arch-top)) calc(${arch} * (50% - var(--arch-half))) calc(${arch} * var(--arch-bottom)) round calc(${arch} * var(--arch-half)) calc(${arch} * var(--arch-half)) 0 0)`;
  const headlineScale = useRamp(arch, [0, 1], [1, 0.36]);
  const headlineOpacity = useRamp(progress, [0.42, 0.5], [1, 0]);
  const doorOpacity = useRamp(progress, [0.42, 0.5], [0, 1]);
  const statsOpacity = useRamp(progress, [0.22, 0.32, 0.5, 0.57], [0, 1, 1, 0]);
  const aboutOpacity = useRamp(progress, [0.62, 0.7], [0, 1]);
  const { profile } = data;
  const degrees = (data.education || []).filter((item) => item.badge).slice(0, 3);

  return (
    <section className="intro-scene" ref={ref} aria-label="About">
      <div className="intro-stage">
        <motion.ul
          className="intro-stats"
          style={still ? undefined : { opacity: statsOpacity }}
        >
          {headlineStats(data).map((stat) => (
            <li key={stat.label}>
              <strong>{stat.value}</strong>
              <span>{stat.label}</span>
              <svg viewBox="0 0 120 40" aria-hidden="true">
                <path d="M2 4h52l58 30" />
                <circle cx="113" cy="35" r="3" />
              </svg>
            </li>
          ))}
        </motion.ul>

        <motion.div className="intro-panel" style={still ? undefined : { clipPath }}>
          <motion.div
            className="intro-headline"
            style={still ? undefined : { scale: headlineScale, opacity: headlineOpacity }}
          >
            <p>
              Literature that
              <br />
              remembers the land
            </p>
            <span>Regional memory, ecocriticism and folklore from the deep south of Tamil Nadu.</span>
          </motion.div>

          <motion.div className="about-panel" style={still ? undefined : { opacity: doorOpacity }}>
            <motion.div
              className="about-inner"
              style={still ? undefined : { opacity: aboutOpacity }}
            >
              <div className={`about-arch ${portrait.uploaded ? 'is-photo' : ''}`}>
                <img src={portrait.src} alt="" loading="lazy" />
              </div>
              <div className="about-copy">
                <p className="label">About me</p>
                <Statement name={profile.name} progress={progress} still={still} />
                <p className="about-summary">{profile.summary}</p>
                <dl>
                  {degrees.map((item) => (
                    <div key={item.degree}>
                      <dt>{item.degree}</dt>
                      <dd>{item.badge}</dd>
                    </div>
                  ))}
                </dl>
                <button type="button" className="text-button" onClick={() => onNavigate('about')}>
                  Full background
                </button>
              </div>
            </motion.div>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
