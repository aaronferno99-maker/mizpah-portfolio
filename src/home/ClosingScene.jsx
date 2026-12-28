import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import VisitorCount from '../components/VisitorCount';
import { safeUrl } from '../utils/imageUpload';

const indiaTime = () =>
  new Date().toLocaleTimeString('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: 'numeric',
    minute: '2-digit',
  });

export default function ClosingScene({ data, onNavigate, onOpenLms, visitorCount }) {
  const { profile } = data;
  const [time, setTime] = useState(indiaTime);
  useEffect(() => {
    const timer = setInterval(() => setTime(indiaTime()), 20000);
    return () => clearInterval(timer);
  }, []);

  return (
    <>
      <section className="doors-scene" aria-label="Student portal and blog">
        <button type="button" className="door is-portal" onClick={onOpenLms}>
          <span className="door-arch">
            <span className="door-big">NET</span>
          </span>
          <span className="door-text">
            <strong>UGC NET and SET portal</strong>
            <span>Timed quizzes, revision flashcards and video lessons for students.</span>
          </span>
        </button>
        <button type="button" className="door is-blog" onClick={() => onNavigate('blog')}>
          <span className="door-arch">
            <img src="/blog-hero.jpg" alt="" loading="lazy" decoding="async" />
          </span>
          <span className="door-text">
            <strong>Literary blog</strong>
            <span>Essays on books, cinema, languages and travel.</span>
          </span>
        </button>
      </section>

      <section className="closing-scene" aria-labelledby="closing-title">
        <h2 id="closing-title">
          Have a question?
          <br />
          Let&apos;s read it <em>closely</em>.
        </h2>
        <button type="button" className="pill-button" onClick={() => onNavigate('contact')}>
          <span className="pill-dot" aria-hidden="true">
            <ArrowRight />
          </span>
          Write to me
        </button>
        <ul className="closing-links">
          {(profile.academicProfiles || []).map((item) => (
            <li key={item.url}>
              <a href={safeUrl(item.url)} target="_blank" rel="noopener noreferrer">
                {item.label.replace(/\s*\(.*\)/, '')}
              </a>
            </li>
          ))}
        </ul>
        <p className="signature" aria-hidden="true">
          {profile.name.split(' ')[0]}
        </p>
        <footer>
          <p>
            {profile.name}, {profile.institution}
          </p>
          <VisitorCount count={visitorCount} />
          <p>
            {profile.location.split(',')[0]}, {time} IST
          </p>
        </footer>
      </section>
    </>
  );
}
