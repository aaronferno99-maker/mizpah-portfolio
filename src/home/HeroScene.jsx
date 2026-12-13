import { useState } from 'react';
import { ArrowRight, Camera, Edit3, RotateCcw } from 'lucide-react';
import { compressAndReadImageFile } from '../utils/imageUpload';
import { roleLines, selectedWork, shortTitle } from './homeData';
import CvRequestModal from '../components/CvRequestModal';

const COVER_TONES = ['cream', 'red', 'blue', 'sky', 'ochre'];

function closingLine(summary = '') {
  const sentences = summary.split(/(?<=\.)\s+(?=[A-Z])/).filter(Boolean);
  return sentences.length > 1 ? sentences[sentences.length - 1] : '';
}

export default function HeroScene({
  data,
  blogData,
  portrait,
  onNavigate,
  onOpenEditor,
  onUpdateHeroImage,
  onUpdateCvApproval,
}) {
  const { profile } = data;
  const [status, setStatus] = useState('');
  const [cvModalOpen, setCvModalOpen] = useState(false);
  const line = closingLine(profile.summary);
  const photos = (blogData?.posts || []).map((post) => post.coverImage).filter((src) => src && !/hero-character/.test(src));
  const tiles = selectedWork(data, 6).flatMap((work, index) => [
    { id: work.id, work, tone: COVER_TONES[index % COVER_TONES.length] },
    ...(photos.length && index % 2 === 0
      ? [{ id: `photo-${index}`, photo: photos[(index / 2) % photos.length] }]
      : []),
  ]);

  const handleFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      setStatus('Updating photo…');
      onUpdateHeroImage(await compressAndReadImageFile(file, 1100, 0.85));
      setStatus('Photo updated');
    } catch (error) {
      setStatus(error?.message || 'The photo could not be updated. Please try another one.');
    }
    setTimeout(() => setStatus(''), 3000);
  };

  return (
    <section className="hero-scene" id="overview" tabIndex={-1} aria-label="Introduction">
      <div className="hero-strip" aria-hidden="true">
        <div className="hero-strip-track">
          {[...tiles, ...tiles].map((tile, index) =>
            tile.photo ? (
              <img
                key={`${tile.id}-${index}`}
                className="hero-tile"
                src={tile.photo}
                alt=""
                loading="lazy"
                decoding="async"
              />
            ) : (
              <div key={`${tile.id}-${index}`} className={`hero-tile cover tone-${tile.tone}`}>
                <span className="cover-year">{tile.work.year}</span>
                <span className="cover-title">{shortTitle(tile.work.title)}</span>
              </div>
            )
          )}
        </div>
      </div>

      <div className={`hero-portrait ${portrait.uploaded ? 'is-photo' : ''}`}>
        <img
          src={portrait.src}
          alt={portrait.uploaded ? `Portrait of ${profile.name}` : `Illustrated portrait of ${profile.name}, smiling and holding a laptop`}
          width={583}
          height={935}
          fetchPriority="high"
        />
      </div>

      <div className="hero-copy">
        <h1>
          <span className="label">Hi, I&apos;m {profile.name}</span>
          {roleLines(profile.role).map((text) => (
            <span key={text} className="hero-role">
              {text}
            </span>
          ))}
        </h1>
        <div className="hero-actions">
          <button type="button" className="pill-button" onClick={() => onNavigate('publications')}>
            <span className="pill-dot" aria-hidden="true">
              <ArrowRight />
            </span>
            Read my work
          </button>
          <button type="button" className="text-button" onClick={() => setCvModalOpen(true)}>
            Request CV
          </button>
        </div>
        {onOpenEditor && (
          <div className="hero-edit">
            <button type="button" onClick={() => onOpenEditor('profile')}>
              <Edit3 aria-hidden="true" /> Edit details
            </button>
            <button type="button" onClick={() => onOpenEditor('socialLinks')}>
              <Edit3 aria-hidden="true" /> Edit links
            </button>
            {onUpdateHeroImage && (
              <label>
                <Camera aria-hidden="true" /> Change photo
                <input type="file" accept="image/*" onChange={handleFile} className="sr-only" />
              </label>
            )}
            {portrait.uploaded && onUpdateHeroImage && (
              <button type="button" onClick={() => onUpdateHeroImage('./hero-character.jpg')}>
                <RotateCcw aria-hidden="true" /> Use the illustration
              </button>
            )}
            {status && <span role="status">{status}</span>}
          </div>
        )}
      </div>

      <div className="hero-aside">
        {line && <p>{line}</p>}
        <span className="signature" aria-hidden="true">
          {profile.name.split(' ')[0]}
        </span>
      </div>

      <CvRequestModal
        open={cvModalOpen}
        onClose={() => setCvModalOpen(false)}
        profile={profile}
        approvedEmails={data?.approvedCvEmails || []}
        approvedCodes={data?.approvedCvCodes || []}
        isProfessor={Boolean(onOpenEditor)}
        onUpdateApproval={onUpdateCvApproval}
      />
    </section>
  );
}
