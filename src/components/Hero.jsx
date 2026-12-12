import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Award,
  BookOpen,
  Camera,
  Download,
  Edit3,
  ExternalLink,
  Globe,
  GraduationCap,
  LogIn,
  Mail,
  Play,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { InstagramIcon } from './SocialBrandIcons';
import { profile as defaultProfile } from '../data/cvData';
import { compressAndReadImageFile } from '../utils/imageUpload';

function getSocialTileVisual(label = '') {
  const lower = label.toLowerCase();
  if (lower.includes('scholar')) {
    return {
      gradient: 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)',
      content: <GraduationCap className="h-5 w-5 text-white" aria-hidden="true" />,
    };
  }
  if (lower.includes('orcid')) {
    return {
      gradient: 'linear-gradient(135deg, #a6ce39 0%, #4d7c0f 100%)',
      content: <span className="font-sans text-sm font-black text-white">iD</span>,
    };
  }
  if (lower.includes('vidwan')) {
    return {
      gradient: 'linear-gradient(135deg, #ec4899 0%, #9333ea 100%)',
      content: <Award className="h-5 w-5 text-white" aria-hidden="true" />,
    };
  }
  if (lower.includes('researchgate')) {
    return {
      gradient: 'linear-gradient(135deg, #14b8a6 0%, #0f766e 100%)',
      content: <span className="font-mono text-xs font-extrabold text-white">RG</span>,
    };
  }
  if (lower.includes('linkedin')) {
    return {
      gradient: 'linear-gradient(135deg, #0ea5e9 0%, #0369a1 100%)',
      content: <span className="font-sans text-sm font-extrabold text-white">in</span>,
    };
  }
  if (lower.includes('youtube')) {
    return {
      gradient: 'linear-gradient(135deg, #ef4444 0%, #b91c1c 100%)',
      content: <Play className="h-4 w-4 fill-white text-white" aria-hidden="true" />,
    };
  }
  if (lower.includes('instagram') || lower.includes('insta')) {
    return {
      gradient: 'linear-gradient(135deg, #f59e0b 0%, #ec4899 55%, #8b5cf6 100%)',
      content: <InstagramIcon className="h-4 w-4 text-white" aria-hidden="true" />,
    };
  }
  return {
    gradient: 'linear-gradient(135deg, #ff7a00 0%, #ea580c 100%)',
    content: <Globe className="h-4 w-4 text-white" aria-hidden="true" />,
  };
}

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
  onOpenClientLogin,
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
  const icssrCount = (data?.icssrAndCreative || []).filter(
    (item) => !item.tags?.includes('Creative Publication')
  ).length;
  const pubTotal =
    (data?.journalArticles?.length || 7) +
    (data?.proceedingsChapters?.length || 9) +
    (data?.icssrAndCreative ? icssrCount : 2);
  const papersTotal = data?.papersPresented?.length || 22;
  const fdpTotal = data?.fdps?.length || 20;
  const certTotal = data?.certifications?.length || 22;
  const workshopTotal = data?.workshops?.length || 12;

  const dynamicHighlights = [
    {
      value: String(pubTotal),
      label: 'Publications',
      detail: `${data?.journalArticles?.length || 7} Journal Articles • ${data?.proceedingsChapters?.length || 9} Chapters • 2 ICSSR`,
    },
    {
      value: String(papersTotal),
      label: 'Papers Presented',
      detail: '13 International • 9 National Forums',
    },
    {
      value: '4×',
      label: 'UGC-NET (incl. JRF)',
      detail: 'Up to 99.35 Percentile • 3× GATE',
    },
    {
      value: String(fdpTotal),
      label: 'FDPs Attended',
      detail: `Plus ${certTotal} Certifications & ${workshopTotal} Workshops`,
    },
  ];

  return (
    <section
      id="overview"
      tabIndex={-1}
      className="relative overflow-hidden pt-4 pb-16 sm:pt-8 sm:pb-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-8">
          {/* Left Column: Social Badges, Bold Headline, Summary, Pill CTAs */}
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="space-y-6 lg:col-span-6"
          >
            {/* Glossy 3D Icon Tiles (matching screenshot row above headline) */}
            <motion.ul
              variants={itemVariants}
              className="flex flex-wrap items-center gap-3"
              role="list"
              aria-label="Academic and social profiles"
            >
              {(profile.academicProfiles || []).map((tile) => {
                const visual = getSocialTileVisual(tile.label);
                return (
                  <li key={`${tile.label}-${tile.url}`}>
                    <motion.a
                      href={tile.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={tile.label}
                      title={`${tile.label}${tile.handle ? ` (${tile.handle})` : ''}`}
                      whileHover={{ y: -4, scale: 1.08 }}
                      whileTap={{ scale: 0.96 }}
                      transition={{ type: 'spring', stiffness: 400, damping: 20 }}
                      className="glossy-squircle h-11 w-11 no-underline"
                      style={{ background: visual.gradient }}
                    >
                      {visual.content}
                    </motion.a>
                  </li>
                );
              })}
              {onOpenEditor && (
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenEditor('socialLinks')}
                    title="Add or edit live social media links"
                    aria-label="Edit social media links"
                    className="inline-flex h-11 items-center gap-1 rounded-2xl px-3 text-xs font-bold cursor-pointer"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      border: '1px dashed var(--border-strong)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    <Edit3 className="h-3.5 w-3.5" style={{ color: 'var(--accent-strong)' }} aria-hidden="true" />
                    <span>Links</span>
                  </button>
                </li>
              )}
            </motion.ul>

            {/* Bold Headline */}
            <motion.div variants={itemVariants} className="space-y-2.5">
              <h1 className="fluid-hero-title font-extrabold tracking-tight">
                Hi, I&apos;m <span style={{ color: 'var(--text-primary)' }}>{profile.name}</span>
              </h1>
              <div className="space-y-0.5">
                <p
                  className="flex items-center gap-2 text-sm font-semibold sm:text-base"
                  style={{ color: 'var(--accent-strong)' }}
                >
                  <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{profile.role}</span>
                </p>
                <p className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
                  {profile.institution}
                </p>
              </div>
            </motion.div>

            {/* Summary Bio */}
            <motion.p
              variants={itemVariants}
              className="prose-pretty text-sm leading-relaxed sm:text-base"
              style={{ color: 'var(--text-secondary)' }}
            >
              {profile.summary}
            </motion.p>

            {/* Dual Pill CTAs matching screenshot */}
            <motion.div variants={itemVariants} className="flex flex-wrap items-center gap-4 pt-1">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex min-h-12 items-center gap-2.5 rounded-full px-7 py-3 text-sm font-bold text-white shadow-lg transition-transform hover:scale-[1.03] cursor-pointer"
                style={{
                  backgroundColor: '#ff7a00',
                  boxShadow: '0 10px 26px rgb(255 122 0 / 0.35)',
                }}
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>Download CV</span>
              </button>

              <button
                type="button"
                onClick={() => (onNavigate ? onNavigate('contact') : null)}
                className="inline-flex min-h-12 items-center gap-2.5 rounded-full px-7 py-3 text-sm font-bold no-underline transition-colors cursor-pointer"
                style={{
                  backgroundColor: 'transparent',
                  border: '1.5px solid var(--accent)',
                  color: 'var(--text-primary)',
                }}
              >
                <Mail className="h-4 w-4" style={{ color: 'var(--accent-strong)' }} aria-hidden="true" />
                <span>Contact Me</span>
              </button>

              {onOpenEditor && (
                <button
                  type="button"
                  onClick={() => onOpenEditor('profile')}
                  className="inline-flex min-h-12 items-center gap-2 rounded-full px-5 py-3 text-xs font-bold transition-colors cursor-pointer"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    border: '1px solid var(--border-strong)',
                    color: 'var(--accent-strong)',
                  }}
                >
                  <Edit3 className="h-4 w-4" aria-hidden="true" />
                  <span>Edit Portfolio</span>
                </button>
              )}

              {onOpenClientLogin && (
                <button
                  type="button"
                  onClick={onOpenClientLogin}
                  className="inline-flex min-h-12 items-center gap-2 rounded-full px-5 py-3 text-sm font-bold cursor-pointer"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    border: '1px solid var(--border-strong)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <LogIn className="h-4 w-4" aria-hidden="true" />
                  <span>Client Login</span>
                </button>
              )}
            </motion.div>

            {/* Quick Verified Academic IDs */}
            <motion.div
              variants={itemVariants}
              className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 font-mono text-xs"
              style={{ color: 'var(--text-muted)' }}
            >
              {(profile.academicProfiles || [])
                .filter(
                  (p) =>
                    p.label.toLowerCase().includes('orcid') ||
                    p.label.toLowerCase().includes('vidwan')
                )
                .map((p) => (
                  <a
                    key={p.label}
                    href={p.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 no-underline hover:underline"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    <span>
                      {p.label.includes('Vidwan') ? `Vidwan ${p.handle}` : `${p.label}: ${p.handle}`}
                    </span>
                    <ExternalLink className="h-3 w-3 opacity-75" aria-hidden="true" />
                  </a>
                ))}
            </motion.div>
          </motion.div>

          {/* Right Column: 3D Character Illustration + Floating Animated Badges */}
          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="relative mx-auto flex w-full max-w-lg items-center justify-center lg:col-span-6"
          >
            {/* Warm Orange + Cool Indigo Back-Glow Behind Character */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-6 -z-10 rounded-full opacity-45 blur-3xl"
              style={{
                background:
                  'radial-gradient(circle at 45% 45%, rgba(255, 122, 0, 0.42), rgba(139, 92, 246, 0.25) 55%, transparent 78%)',
              }}
            />

            {/* Main Character / Uploaded Scholar Portrait */}
            <div className="relative aspect-square w-full max-w-[440px]">
              <img
                src={heroImage}
                alt={
                  isCustomHeroImage
                    ? `Uploaded portrait of ${profile.name}`
                    : '3D stylized portrait of Mizpah R wearing glasses and an orange hoodie holding a laptop'
                }
                width={800}
                height={800}
                fetchPriority="high"
                decoding="async"
                className={
                  isCustomHeroImage
                    ? 'h-full w-full rounded-[2rem] object-cover shadow-2xl border-2 border-white/15'
                    : 'hero-character-blend h-full w-full object-cover'
                }
              />

              {onUpdateHeroImage && (
                <div className="absolute inset-x-0 -bottom-3 z-20 flex flex-wrap items-center justify-center gap-2">
                  <label
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold shadow-lg transition-transform hover:scale-[1.03] cursor-pointer"
                    style={{
                      backgroundColor: 'var(--bg-nav-pill)',
                      border: '1px solid var(--accent-border)',
                      color: 'var(--text-primary)',
                      backdropFilter: 'blur(12px)',
                    }}
                  >
                    <Camera className="h-3.5 w-3.5" style={{ color: 'var(--accent-strong)' }} aria-hidden="true" />
                    <span>Update Image</span>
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
                      className="inline-flex min-h-9 items-center gap-1 rounded-full px-3 py-1.5 text-xs font-bold shadow-lg cursor-pointer"
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        border: '1px solid var(--border-strong)',
                        color: 'var(--text-secondary)',
                      }}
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

              {/* Floating 3D Badge 1: Purple/Pink "Hi" Speech Bubble (top-left) */}
              <motion.div
                aria-hidden="true"
                animate={{ y: [0, -8, 0], rotate: [-4, 2, -4] }}
                transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
                className="glossy-squircle absolute left-4 top-8 px-4 py-2 text-lg font-black text-yellow-300 sm:left-8 sm:top-10"
                style={{
                  background: 'linear-gradient(135deg, #d946ef 0%, #9333ea 100%)',
                  borderRadius: '1.25rem',
                }}
              >
                Hi!
              </motion.div>

              {/* Floating 3D Badge 2: Orange "AI" Literary Studies Squircle (top-right) */}
              <motion.div
                aria-hidden="true"
                animate={{ y: [0, 9, 0], rotate: [6, 12, 6] }}
                transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut', delay: 0.4 }}
                className="glossy-squircle absolute right-3 top-20 h-14 w-14 flex-col sm:right-6 sm:top-24 sm:h-16 sm:w-16"
                style={{
                  background: 'linear-gradient(135deg, #fbbf24 0%, #f97316 100%)',
                  borderRadius: '1.1rem',
                }}
              >
                <span className="text-xl font-black leading-none text-white sm:text-2xl">Ai</span>
                <span className="text-[9px] font-bold uppercase tracking-wider text-white/90">
                  Lit
                </span>
              </motion.div>

              {/* Floating 3D Badge 3: Color Spectrum Ring (mid-left, matching screenshot) */}
              <motion.div
                aria-hidden="true"
                animate={{ y: [0, 6, 0], rotate: [0, 18, 0] }}
                transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut', delay: 0.2 }}
                className="absolute left-2 top-1/2 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full shadow-xl sm:left-4 sm:h-14 sm:w-14"
                style={{
                  background:
                    'conic-gradient(#ef4444, #f59e0b, #eab308, #22c55e, #06b6d4, #6366f1, #ec4899, #ef4444)',
                  boxShadow: '0 10px 24px rgb(0 0 0 / 0.4)',
                }}
              >
                <div className="h-5 w-5 rounded-full bg-[#070c1a]" />
              </motion.div>

              {/* Floating 3D Badge 4: Mini Academic Card (bottom-left, matching screenshot) */}
              <motion.div
                aria-hidden="true"
                animate={{ y: [0, -7, 0], rotate: [-5, -2, -5] }}
                transition={{ duration: 4.8, repeat: Infinity, ease: 'easeInOut', delay: 0.7 }}
                className="absolute bottom-14 left-2 flex items-center gap-2 rounded-2xl px-3 py-2 shadow-2xl sm:bottom-16 sm:left-4"
                style={{
                  background: 'linear-gradient(135deg, #38bdf8 0%, #6366f1 100%)',
                  boxShadow: 'inset 0 1px 1px rgb(255 255 255 / 0.5), 0 14px 28px rgb(0 0 0 / 0.45)',
                }}
              >
                <BookOpen className="h-4 w-4 text-white" />
                <span className="font-mono text-xs font-extrabold text-white">UGC-JRF</span>
              </motion.div>

              {/* Floating 3D Badge 5: White Glass Credential Chip (mid-right) */}
              <motion.div
                aria-hidden="true"
                animate={{ y: [0, -6, 0], rotate: [-8, -4, -8] }}
                transition={{ duration: 5.2, repeat: Infinity, ease: 'easeInOut', delay: 0.3 }}
                className="absolute right-2 top-[54%] flex items-center gap-1.5 rounded-xl bg-white/95 px-2.5 py-1.5 shadow-xl sm:right-6"
              >
                <span className="h-2.5 w-2.5 rounded-full bg-orange-500" />
                <span className="font-mono text-[11px] font-extrabold text-slate-900">PhD</span>
              </motion.div>

              {/* Floating 3D Badge 6: Purple 3D "18" Publications Squircle (bottom-right, matching Pr tile) */}
              <motion.div
                aria-hidden="true"
                animate={{ y: [0, 8, 0], rotate: [-10, -4, -10] }}
                transition={{ duration: 4.6, repeat: Infinity, ease: 'easeInOut', delay: 0.9 }}
                className="glossy-squircle absolute bottom-8 right-4 h-14 w-14 flex-col sm:bottom-10 sm:right-8 sm:h-16 sm:w-16"
                style={{
                  background: 'linear-gradient(135deg, #8b5cf6 0%, #5b21b6 100%)',
                  borderRadius: '1.1rem',
                }}
              >
                <span className="font-mono text-xl font-black leading-none text-white sm:text-2xl">
                  18
                </span>
                <span className="text-[9px] font-bold uppercase tracking-wider text-purple-100">
                  Pubs
                </span>
              </motion.div>
            </div>
          </motion.div>
        </div>

        {/* 4-Metric Glass Highlights Bar */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45 }}
          className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          {dynamicHighlights.map((stat, idx) => (
            <motion.div
              key={stat.label}
              whileHover={{ y: -3 }}
              transition={{ duration: 0.2 }}
              className="glass-card relative overflow-hidden rounded-2xl p-5"
              style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <div
                aria-hidden="true"
                className="absolute inset-x-0 top-0 h-0.5"
                style={{
                  background:
                    idx % 2 === 0
                      ? 'linear-gradient(90deg, #ff7a00, #f59e0b)'
                      : 'linear-gradient(90deg, #8b5cf6, #38bdf8)',
                }}
              />
              <p
                className="font-mono text-3xl font-extrabold tracking-tight"
                style={{ color: 'var(--accent-strong)' }}
              >
                {stat.value}
              </p>
              <p className="mt-1 text-sm font-bold uppercase tracking-wider">{stat.label}</p>
              <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                {stat.detail}
              </p>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
