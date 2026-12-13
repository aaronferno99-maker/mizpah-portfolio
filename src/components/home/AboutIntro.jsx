import { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { firstSentence, splitRole } from './homeData';

// One word that brightens as the paragraph scrolls past
function Word({ children, progress, range, accent }) {
  const [from, to] = range;
  const opacity = useTransform(progress, (v) => 0.18 + 0.82 * Math.min(1, Math.max(0, (v - from) / (to - from))));
  return (
    <motion.span style={{ opacity }} className={accent ? 'about-accent' : undefined}>
      {children}{' '}
    </motion.span>
  );
}

export default function AboutIntro({ data, onNavigate }) {
  const profile = data?.profile || {};
  const education = data?.education || [];
  const heroImage = profile.heroImage || './hero-character.jpg';
  const textRef = useRef(null);
  const reduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: textRef, offset: ['start 85%', 'end 45%'] });

  // "I'm Mizpah R, a UGC Senior Research Fellow with guest teaching experience at …"
  const lead = firstSentence(profile.summary).replace(/\.$/, '');
  const accentPhrase = splitRole(profile.role)[0] || '';
  const startsWithRole = accentPhrase && lead.startsWith(accentPhrase);
  const rest = startsWithRole ? lead.slice(accentPhrase.length).trim() : lead;
  const words = [
    ...`I'm ${profile.name},${startsWithRole ? ' a' : ''}`.split(' ').map((w) => ({ w })),
    ...(startsWithRole ? accentPhrase.split(' ').map((w) => ({ w, accent: true })) : []),
    ...`${rest}.`.split(' ').map((w) => ({ w })),
  ].filter(({ w }) => w);

  const moreSummary = (profile.summary || '').slice(firstSentence(profile.summary).length).trim();

  return (
    <section aria-labelledby="about-intro-title" className="about-intro relative overflow-hidden">
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-20 sm:px-6 sm:py-28 lg:grid-cols-12 lg:gap-16 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto w-full max-w-[15rem] sm:max-w-[20rem] lg:col-span-4 lg:max-w-none"
        >
          <div className="about-arch">
            <img src={heroImage} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
          </div>
        </motion.div>

        <div className="lg:col-span-8">
          <p className="eyebrow about-eyebrow">About me</p>
          <h2 id="about-intro-title" ref={textRef} className="about-lead mt-5">
            {reduceMotion
              ? words.map(({ w, accent }, i) => (
                  <span key={i} className={accent ? 'about-accent' : undefined}>
                    {w}{' '}
                  </span>
                ))
              : words.map(({ w, accent }, i) => (
                  <Word
                    key={i}
                    progress={scrollYProgress}
                    range={[i / words.length, Math.min(1, (i + 2) / words.length)]}
                    accent={accent}
                  >
                    {w}
                  </Word>
                ))}
          </h2>

          {moreSummary && (
            <p className="mt-6 max-w-2xl text-sm leading-relaxed sm:text-base" style={{ color: 'rgb(18 26 51 / 0.75)' }}>
              {moreSummary}
            </p>
          )}

          {education.length > 0 && (
            <ol className="mt-10 grid grid-cols-2 gap-x-6 gap-y-5 border-t pt-6 sm:grid-cols-4" style={{ borderColor: 'rgb(18 26 51 / 0.15)' }}>
              {education.slice(0, 4).map((item) => (
                <li key={`${item.degree}-${item.period}`}>
                  <p className="font-serif text-2xl leading-none" style={{ color: '#121a33' }}>
                    {item.period}
                  </p>
                  <p className="mt-2 font-mono text-[0.62rem] uppercase tracking-[0.16em]" style={{ color: 'rgb(18 26 51 / 0.65)' }}>
                    {item.degree}
                  </p>
                  {item.badge && (
                    <p className="mt-1 text-xs font-semibold" style={{ color: '#2a56c4' }}>
                      {item.badge}
                    </p>
                  )}
                </li>
              ))}
            </ol>
          )}

          <button type="button" onClick={() => onNavigate?.('about')} className="pill-cta about-cta mt-10">
            <span className="pill-cta-icon">
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </span>
            <span>Read the full profile</span>
          </button>
        </div>
      </div>
    </section>
  );
}
