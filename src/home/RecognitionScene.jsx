import { useRef, useState } from 'react';
import { useMotionValueEvent, useScroll } from 'framer-motion';
import { bigNumbers } from './homeData';

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

function RollingNumber({ value }) {
  return (
    <span className="rolling" role="img" aria-label={value}>
      {[...value].map((char, index) =>
        /\d/.test(char) ? (
          // Counting from the right keeps each wheel in place when the number gets longer
          <span key={value.length - index} className="wheel" aria-hidden="true">
            <span style={{ transform: `translateY(${-Number(char) * 10}%)` }}>
              {DIGITS.map((digit) => (
                <i key={digit}>{digit}</i>
              ))}
            </span>
          </span>
        ) : (
          <span key={value.length - index} aria-hidden="true">
            {char}
          </span>
        )
      )}
    </span>
  );
}

export default function RecognitionScene({ data, still, onNavigate }) {
  const ref = useRef(null);
  const [active, setActive] = useState(0);
  const numbers = bigNumbers(data);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  useMotionValueEvent(scrollYProgress, 'change', (value) =>
    setActive(Math.min(numbers.length - 1, Math.max(0, Math.floor(value * numbers.length))))
  );
  const current = numbers[Math.min(active, numbers.length - 1)];

  return (
    <section
      className="recognition-scene"
      ref={ref}
      style={{ '--steps': numbers.length }}
      aria-labelledby="recognition-title"
    >
      <div className="recognition-stage">
        <h2 id="recognition-title">
          The numbers, <em>and the honours</em>
        </h2>
        <div className="recognition-grid">
          {still ? (
            <ul className="number-list">
              {numbers.map((item) => (
                <li key={item.label}>
                  <strong>{item.value}</strong> {item.label}
                </li>
              ))}
            </ul>
          ) : (
            <div className="big-number">
              <RollingNumber value={current.value} />
              <p>{current.label}</p>
              <p className="big-note">{current.note}</p>
              <div className="number-progress" aria-hidden="true">
                {numbers.map((item, index) => (
                  <i key={item.label} className={index <= active ? 'is-on' : ''} />
                ))}
              </div>
            </div>
          )}
          <div className="honours">
            <ul>
              {(data.awards || []).slice(0, 7).map((award) => (
                <li key={award.title}>
                  <span>{award.date}</span>
                  <p>{award.title.split(/:| – /)[0]}</p>
                </li>
              ))}
            </ul>
            <button type="button" className="text-button" onClick={() => onNavigate('credentials')}>
              All awards and certificates
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
