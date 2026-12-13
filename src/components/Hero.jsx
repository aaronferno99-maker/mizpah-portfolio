import { useRef, useState } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { ArrowRight, Camera, Download, Edit3, RotateCcw } from 'lucide-react';
import { shortProfileLabel, splitRole } from './home/homeData';
import { profile as defaultProfile } from '../data/cvData';
import { compressAndReadImageFile } from '../utils/imageUpload';

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.08, delayChildren: 0.05 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] },
  },
};

export default function Hero({
  data,
  onNavigate,
  onOpenEditor,
  onUpdateHeroImage,
}) {
  const profile = data?.profile || defaultProfile;
  const heroImage = profile.heroImage || './hero-character.jpg';
  const isCustomHeroImage = Boolean(
    profile.heroImage &&
      !profile.heroImage.endsWith('/hero-character.jpg') &&
      profile.heroImage !== 'hero-character.jpg'
  );
  const [uploadStatus, setUploadStatus] = useState('');

  const handleHeroFileChange = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || !onUpdateHeroImage) return;
    try {
      setUploadStatus('Updating image...');
      const dataUrl = await compressAndReadImageFile(file, 1100, 0.85);
      onUpdateHeroImage(dataUrl);
      setUploadStatus('Portrait updated!');
      setTimeout(() => setUploadStatus(''), 2500);
    } catch (err) {
      setUploadStatus(err?.message || 'Could not update image.');
      setTimeout(() => setUploadStatus(''), 3000);
    }
  };

  const roleParts = splitRole(profile.role);
  const firstName = (profile.name || '').split(' ')[0];
  const sectionRef = useRef(null);
  const reduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ['start start', 'end start'] });
  const portraitY = useTransform(scrollYProgress, [0, 1], reduceMotion ? [0, 0] : [0, 140]);
  const titleY = useTransform(scrollYProgress, [0, 1], reduceMotion ? [0, 0] : [0, -60]);
  const fade = useTransform(scrollYProgress, (v) => (reduceMotion ? 1 : Math.max(0.15, 1 - v / 0.75)));

  return (
    <section
      id="overview"
      ref={sectionRef}
      tabIndex={-1}
      className="hero-stage relative overflow-hidden"
    >
      <div className="relative mx-auto grid min-h-[calc(100svh-5.5rem)] max-w-7xl grid-cols-1 items-end gap-6 px-4 pb-12 pt-6 sm:px-6 lg:grid-cols-12 lg:px-8 lg:pb-20">
        {/* Portrait: sits behind the headline on small screens and to the right on large ones */}
        <motion.div
          style={{ y: portraitY }}
          initial={{ opacity: 0, scale: 1.04 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
          className="relative order-1 mx-auto w-full max-w-[240px] self-center sm:max-w-[400px] lg:order-2 lg:col-span-6 lg:col-start-7 lg:row-start-1 lg:max-w-none"
        >
          <div aria-hidden="true" className="hero-portrait-glow" />
          <div className="relative mx-auto aspect-[4/5] w-full max-w-[520px]">
            <img
              src={heroImage}
              alt={
                isCustomHeroImage
                  ? `Portrait of ${profile.name}`
                  : `Illustrated portrait of ${profile.name} holding a laptop`
              }
              width={800}
              height={1000}
              fetchPriority="high"
              decoding="async"
              className={
                isCustomHeroImage
                  ? 'hero-portrait-arch h-full w-full object-cover'
                  : 'hero-character-blend h-full w-full object-cover'
              }
            />

            {onUpdateHeroImage && (
              <div className="absolute inset-x-0 -bottom-3 z-20 flex flex-wrap items-center justify-center gap-2">
                <label className="hero-chip cursor-pointer">
                  <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Update image</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleHeroFileChange}
                    className="sr-only"
                    aria-label="Upload new landing hero portrait image"
                  />
                </label>
                {isCustomHeroImage && (
                  <button
                    type="button"
                    onClick={() => onUpdateHeroImage('./hero-character.jpg')}
                    className="hero-chip cursor-pointer"
                  >
                    <RotateCcw className="h-3 w-3" aria-hidden="true" />
                    <span>Reset</span>
                  </button>
                )}
                {uploadStatus && (
                  <span
                    role="status"
                    className="rounded-full bg-emerald-600 px-3 py-1 text-[11px] font-bold text-white shadow"
                  >
                    {uploadStatus}
                  </span>
                )}
              </div>
            )}
          </div>
        </motion.div>

        {/* Headline block */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          style={{ y: titleY, opacity: fade }}
          className="relative z-10 order-2 space-y-6 lg:order-1 lg:col-span-7 lg:col-start-1 lg:row-start-1 lg:self-end"
        >
          <motion.p variants={itemVariants} className="eyebrow">
            Hi, I&apos;m {profile.name}
          </motion.p>

          <motion.h1 variants={itemVariants} className="fluid-hero-title">
            {roleParts.length > 1 ? (
              <>
                <span className="block">{roleParts[1]} &amp;</span>
                <span className="block italic" style={{ color: 'var(--accent-strong)' }}>
                  {roleParts[0]}
                </span>
              </>
            ) : (
              <span className="block">{profile.role}</span>
            )}
          </motion.h1>

          <motion.p
            variants={itemVariants}
            className="max-w-md text-sm leading-relaxed sm:text-base"
            style={{ color: 'var(--text-secondary)' }}
          >
            {profile.institution}
            {profile.location ? ` · ${profile.location}` : ''}
          </motion.p>

          <motion.div variants={itemVariants} className="flex flex-wrap items-center gap-3">
            <button type="button" onClick={() => window.print()} className="pill-cta">
              <span className="pill-cta-icon">
                <Download className="h-4 w-4" aria-hidden="true" />
              </span>
              <span>Download CV</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate?.('contact')}
              className="pill-cta pill-cta-ghost"
            >
              <span>Contact me</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
            {onOpenEditor && (
              <button type="button" onClick={() => onOpenEditor('profile')} className="hero-chip cursor-pointer">
                <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Edit portfolio</span>
              </button>
            )}
          </motion.div>

          <motion.ul
            variants={itemVariants}
            className="flex flex-wrap items-center gap-x-4 gap-y-2"
            aria-label="Academic and social profiles"
          >
            {(profile.academicProfiles || []).map((tile) => (
              <li key={`${tile.label}-${tile.url}`}>
                <a
                  href={tile.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={`${tile.label}${tile.handle ? ` (${tile.handle})` : ''}`}
                  className="mono-link"
                >
                  {shortProfileLabel(tile.label)}
                  <span aria-hidden="true"> ↗</span>
                </a>
              </li>
            ))}
            {onOpenEditor && (
              <li>
                <button
                  type="button"
                  onClick={() => onOpenEditor('socialLinks')}
                  className="mono-link cursor-pointer"
                  aria-label="Edit social media links"
                >
                  + Links
                </button>
              </li>
            )}
          </motion.ul>
        </motion.div>

        {/* Signature note, top right on wide screens */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8, duration: 0.8 }}
          className="pointer-events-none absolute right-8 top-10 hidden max-w-[15rem] text-right xl:block"
          aria-hidden="true"
        >
          <p className="text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
            {(profile.researchInterests || []).slice(0, 3).join(' · ')}
          </p>
          <p className="signature mt-2">{firstName}</p>
        </motion.div>

      </div>
    </section>
  );
}
