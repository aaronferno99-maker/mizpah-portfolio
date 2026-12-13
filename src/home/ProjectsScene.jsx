import { ArrowRight } from 'lucide-react';
import { papersByYear } from './homeData';
import { safeUrl } from '../utils/imageUpload';

const youtubeId = (url = '') => url.match(/(?:youtu\.be\/|[?&]v=)([\w-]{11})/)?.[1];

// Conference papers by year: one square for each paper
function PapersChart({ data }) {
  const years = papersByYear(data);
  return (
    <div className="visual-papers">
      <p>Papers presented, by year</p>
      <div>
        {years.map(([year, count]) => (
          <div key={year}>
            {Array.from({ length: count.International }, (_, i) => (
              <i key={`i${i}`} className="is-international" />
            ))}
            {Array.from({ length: count.National }, (_, i) => (
              <i key={`n${i}`} className="is-national" />
            ))}
            <span>{year}</span>
          </div>
        ))}
      </div>
      <p className="visual-key">
        <i className="is-international" /> International <i className="is-national" /> National
      </p>
    </div>
  );
}

// Coast, palmyra and black soil: the land the PhD is about
function Landscape() {
  return (
    <svg viewBox="0 0 480 320" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="480" height="320" fill="#f3c98b" />
      <circle cx="330" cy="118" r="46" fill="#e4572e" />
      <path d="M0 168c90-22 170-18 250-4s150 12 230-6v60H0z" fill="#3f7fc4" />
      <path d="M0 196c110-24 220-14 480 8v40H0z" fill="#a8cdf2" />
      <path d="M0 222c130-34 300-18 480-2v100H0z" fill="#7a4a2b" />
      <path d="M0 262c150-30 320-8 480-20v78H0z" fill="#1c1412" />
      {[[70, 236, 1], [108, 228, 0.8], [398, 232, 1.15]].map(([x, y, scale]) => (
        <g key={x} transform={`translate(${x} ${y}) scale(${scale})`} stroke="#1c1412" fill="none">
          <path d="M0 0c2-40-2-70 2-100" strokeWidth="5" />
          {[-80, -50, -20, 0, 20, 50, 80].map((angle) => (
            <path key={angle} d="M2-100q0-18 0-34" strokeWidth="9" strokeLinecap="round" transform={`rotate(${angle} 2 -100)`} />
          ))}
        </g>
      ))}
    </svg>
  );
}

// A family map, the tool used in structural family therapy
function FamilyMap() {
  return (
    <svg viewBox="0 0 480 320" aria-hidden="true">
      <g fill="none" stroke="#0b1024" strokeWidth="2">
        <path d="M110 70h60M140 70v70M310 70h60M340 70v70" />
        <path d="M140 160h200" strokeWidth="5" stroke="#2f74dc" />
        <path d="M240 160v58" strokeDasharray="5 7" />
      </g>
      {[[90, 70, 1], [190, 70, 0], [290, 70, 1], [390, 70, 0]].map(([x, y, square]) =>
        square ? (
          <rect key={x} x={x - 20} y={y - 20} width="40" height="40" fill="#f6f0df" stroke="#0b1024" strokeWidth="2" />
        ) : (
          <circle key={x} cx={x} cy={y} r="21" fill="#f6f0df" stroke="#0b1024" strokeWidth="2" />
        )
      )}
      <rect x="114" y="134" width="52" height="52" fill="#0b1024" />
      <circle cx="340" cy="160" r="28" fill="#2f74dc" />
      <circle cx="240" cy="244" r="24" fill="none" stroke="#0b1024" strokeWidth="2" strokeDasharray="5 7" />
    </svg>
  );
}

function Outreach() {
  return (
    <svg viewBox="0 0 480 320" aria-hidden="true">
      <circle cx="240" cy="150" r="66" fill="#0b1024" />
      <path d="M220 116v68l58-34z" fill="#a9d0ff" />
      {[96, 126, 156].map((radius) => (
        <circle key={radius} cx="240" cy="150" r={radius} fill="none" stroke="#2f74dc" strokeWidth="2" opacity={1.3 - radius / 150} />
      ))}
    </svg>
  );
}

function Visual({ project, data }) {
  const videoId = youtubeId(project.link);
  if (videoId) {
    return (
      <img src={`https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`} alt="" loading="lazy" decoding="async" />
    );
  }
  if (/landscape|coursework/i.test(`${project.title} ${project.type}`)) return <Landscape />;
  if (/family|PG project/i.test(`${project.title} ${project.type}`)) return <FamilyMap />;
  if (/youtube|digital content/i.test(`${project.title} ${project.type}`)) return <Outreach />;
  return <PapersChart data={data} />;
}

export default function ProjectsScene({ data, onNavigate }) {
  const projects = data.talksAndProjects || [];
  if (!projects.length) return null;
  return (
    <section className="projects-scene" aria-label="Talks and projects">
      {projects.map((project, index) => (
        <article key={project.title} className="project-panel">
          <header className="scene-bar">
            <p className="label">Talks and projects</p>
            <span className="work-count" aria-hidden="true">
              {String(index + 1).padStart(2, '0')}
              <i> / {String(projects.length).padStart(2, '0')}</i>
            </span>
          </header>
          <div className="project-body">
            <div className="project-copy">
              <p className="label">{project.type}</p>
              <h3>{project.title}</h3>
              <p className="project-place">{project.institution}</p>
              <p className="project-text">{project.description}</p>
              {/^https?:/.test(project.link || '') ? (
                <a className="pill-button" href={safeUrl(project.link)} target="_blank" rel="noopener noreferrer">
                  <span className="pill-dot" aria-hidden="true">
                    <ArrowRight />
                  </span>
                  {project.linkLabel || 'Open the project'}
                </a>
              ) : (
                <button type="button" className="pill-button" onClick={() => onNavigate('projects')}>
                  <span className="pill-dot" aria-hidden="true">
                    <ArrowRight />
                  </span>
                  See the details
                </button>
              )}
            </div>
            <figure className="project-window">
              <div className="project-visual">
                <Visual project={project} data={data} />
              </div>
              <figcaption>
                <span>{project.date}</span>
                <span>{project.type}</span>
              </figcaption>
            </figure>
          </div>
        </article>
      ))}
    </section>
  );
}
