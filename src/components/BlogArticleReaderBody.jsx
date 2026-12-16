import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Film,
  Globe,
  Sparkles,
  Star,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { formatReadableBlogDate, getDayNameFromIsoDate } from '../data/blogData';
import { normalizeExternalUrl } from '../utils/imageUpload';
import { InstagramIcon, YouTubeIcon } from './SocialBrandIcons';

let magazineAudioCtx = null;

function playPaperFlipSound() {
  if (typeof window === 'undefined') return;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!magazineAudioCtx) magazineAudioCtx = new Ctx();
    if (magazineAudioCtx.state === 'suspended') {
      magazineAudioCtx.resume().catch(() => {});
    }
    const ctx = magazineAudioCtx;
    const duration = 0.28;
    const sampleRate = ctx.sampleRate;
    const length = Math.floor(sampleRate * duration);
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);

    // Pinkish filtered paper-brush noise envelope
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      const t = i / length;
      const env = Math.sin(Math.PI * t) * (1 - t * 0.35);
      data[i] = (b0 + b1 + b2 + white * 0.14) * env * 0.42;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.setValueAtTime(1.1, ctx.currentTime);
    filter.frequency.setValueAtTime(1150, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(3200, ctx.currentTime + 0.11);
    filter.frequency.exponentialRampToValueAtTime(850, ctx.currentTime + duration);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.01, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.5, ctx.currentTime + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.005, ctx.currentTime + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start();
  } catch {
    // Ignore Web Audio autoplay restrictions
  }
}

function MagazineSpreadReader({
  post,
  blogMeta,
  blocks,
  dateString,
  fontCss,
  sizeClass,
  embedUrl,
  onOpenLms,
  onCloseReader,
}) {
  const [spreadIndex, setSpreadIndex] = useState(0);
  const [flipDirection, setFlipDirection] = useState(1);
  const [paperSoundOn, setPaperSoundOn] = useState(true);

  useEffect(() => {
    setSpreadIndex(0);
    setFlipDirection(1);
  }, [post.id]);

  // Split essay into two-page spreads (Spread 0 = Cover Feature; Spread 1..N = Spotlight Spreads)
  const spreads = useMemo(() => {
    if (blocks.length <= 4) {
      return [blocks];
    }
    const list = [blocks.slice(0, 4)];
    for (let i = 4; i < blocks.length; i += 4) {
      list.push(blocks.slice(i, i + 4));
    }
    return list;
  }, [blocks]);

  const totalSpreads = spreads.length;
  const activeBlocks = spreads[spreadIndex] || blocks;
  const leftBlocks = activeBlocks.slice(0, Math.ceil(activeBlocks.length / 2));
  const rightBlocks = activeBlocks.slice(leftBlocks.length);

  // Stacked red headline bars matching the uploaded Magazine screenshot
  const headlineWords = String(post.title || 'Editorial Feature').split(/\s+/);
  const headlineLines = [];
  for (let i = 0; i < headlineWords.length && headlineLines.length < 4; i += 2) {
    headlineLines.push(headlineWords.slice(i, i + 2).join(' '));
  }
  if (headlineWords.length > 8 && headlineLines.length === 4) {
    headlineLines[3] = `${headlineLines[3]}…`;
  }

  const quoteText =
    post.magazineQuote ||
    post.excerpt ||
    'Every region, text, and classroom holds a living geography of voice and memory.';
  const calloutTitle = post.magazineCalloutTitle || 'At a glance';
  const calloutLines = String(
    post.magazineCalloutText ||
      `${post.category} Feature • ${dateString}\nPrepared for full-page interactive magazine reading\nExplore insights across literature, pedagogy & culture`
  )
    .split(/\r?\n/)
    .map((l) => l.replace(/^[-*•]\s+/, '').trim())
    .filter(Boolean);

  const photo1 = post.magazinePhoto1 || post.coverImage || './blog-arc-1.jpg';
  const photo2 = post.magazinePhoto2 || blogMeta?.heroImage || './blog-hero.jpg';
  const photo3 = post.magazinePhoto3 || './blog-arc-2.jpg';

  const turnSpread = (nextIdx) => {
    const clamped = Math.max(0, Math.min(totalSpreads - 1, nextIdx));
    if (clamped === spreadIndex) return;
    setFlipDirection(clamped > spreadIndex ? 1 : -1);
    if (paperSoundOn) playPaperFlipSound();
    setSpreadIndex(clamped);
  };

  return (
    <div
      className="min-h-full w-full bg-[#e6e1da] px-3 py-5 text-[#1f140c] sm:px-8 lg:px-12 lg:py-7"
      style={{ fontFamily: fontCss, perspective: '1800px' }}
    >
      {/* Magazine Flipbook Controls Bar */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#d2c8bc] bg-[#faf7f2] px-4 py-2.5 shadow-sm">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#be123c] px-3 py-1 font-mono text-[11px] font-extrabold uppercase tracking-wider text-white">
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Magazine Spread {spreadIndex + 1} / {totalSpreads}</span>
          </span>
          <button
            type="button"
            onClick={() => setPaperSoundOn((s) => !s)}
            className="inline-flex items-center gap-1 rounded-full border border-[#d6c5b3] bg-white px-3 py-1 text-[11px] font-bold text-[#3f210e] hover:bg-amber-50 cursor-pointer"
            title="Toggle realistic paper flip sound"
          >
            {paperSoundOn ? (
              <Volume2 className="h-3.5 w-3.5 text-[#be123c]" aria-hidden="true" />
            ) : (
              <VolumeX className="h-3.5 w-3.5 text-[#7a5c46]" aria-hidden="true" />
            )}
            <span>{paperSoundOn ? 'Paper Sound On' : 'Muted'}</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={spreadIndex === 0}
            onClick={() => turnSpread(spreadIndex - 1)}
            className="inline-flex items-center gap-1 rounded-full border border-[#251307] bg-white px-3.5 py-1.5 text-xs font-extrabold text-[#251307] disabled:opacity-40 hover:bg-rose-50 cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            <span>Flip Back</span>
          </button>
          <button
            type="button"
            disabled={spreadIndex >= totalSpreads - 1}
            onClick={() => turnSpread(spreadIndex + 1)}
            className="inline-flex items-center gap-1 rounded-full bg-[#be123c] px-4 py-1.5 text-xs font-extrabold text-white shadow disabled:opacity-40 hover:bg-[#9f1239] cursor-pointer"
          >
            <span>Flip Page</span>
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* 3D Animated Two-Page Glossy Magazine Spread */}
      <AnimatePresence mode="wait" custom={flipDirection}>
        <motion.div
          key={spreadIndex}
          custom={flipDirection}
          initial={{
            opacity: 0.4,
            rotateY: flipDirection > 0 ? 18 : -18,
            scale: 0.985,
          }}
          animate={{
            opacity: 1,
            rotateY: 0,
            scale: 1,
          }}
          exit={{
            opacity: 0.35,
            rotateY: flipDirection > 0 ? -18 : 18,
            scale: 0.985,
          }}
          transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
          style={{ transformStyle: 'preserve-3d', transformOrigin: 'center center' }}
          className="relative w-full overflow-hidden border border-[#cbc2b6] bg-[#fcfbf8] shadow-[0_24px_60px_rgba(25,15,8,0.22)]"
        >
          {/* Center Magazine Spine Fold Shadow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-1/2 z-20 hidden w-10 -translate-x-1/2 lg:block"
            style={{
              background:
                'linear-gradient(90deg, transparent 0%, rgba(0,0,0,0.05) 38%, rgba(0,0,0,0.14) 50%, rgba(0,0,0,0.04) 62%, transparent 100%)',
            }}
          />

          {/* Magazine Running Header */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e5dfd6] px-6 py-2.5 font-mono text-[11px] font-bold uppercase tracking-wider text-[#6a5a4d] sm:px-10">
            <span>{spreadIndex * 2 + 2} &nbsp;|&nbsp; {post.category} Feature</span>
            <span>Mizpah Literary Magazine &nbsp;•&nbsp; {dateString} &nbsp;|&nbsp; {spreadIndex * 2 + 3}</span>
          </div>

          {spreadIndex === 0 ? (
            /* SPREAD 1: Full-Bleed Top Hero + Stacked Crimson Headline Blocks + 2-Page Columns */
            <div>
              <div className="relative min-h-[260px] w-full overflow-hidden bg-[#2b150c] sm:min-h-[340px]">
                <img
                  src={photo1}
                  alt={post.title}
                  className="h-[280px] w-full object-cover sm:h-[380px]"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-r from-black/55 via-black/20 to-black/45"
                />

                {/* Stacked Crimson Red Title Blocks (Left Overlay) */}
                <div className="absolute left-5 top-1/2 z-10 flex max-w-[78%] -translate-y-1/2 flex-col items-start gap-1.5 sm:left-10 sm:max-w-[52%]">
                  {headlineLines.map((line, idx) => (
                    <span
                      key={idx}
                      className="inline-block bg-[#be123c] px-3.5 py-1 font-sans text-xl font-black leading-tight text-white shadow-md sm:px-4 sm:py-1.5 sm:text-3xl lg:text-4xl"
                    >
                      {line}
                    </span>
                  ))}
                </div>

                {/* Italic Serif Pull-Quote (Top Right Overlay) */}
                <blockquote className="absolute right-5 top-5 z-10 hidden max-w-[36%] text-right font-serif text-sm italic leading-relaxed text-white drop-shadow-md md:block lg:right-10 lg:top-8 lg:text-base">
                  <span className="mr-1 font-serif text-3xl font-black not-italic leading-none text-[#fb7185]">
                    &ldquo;
                  </span>
                  {quoteText}
                </blockquote>
              </div>

              {/* Lower Half: Left Page (Author + Drop-Cap Columns) & Right Page (Columns + Tinted Callout) */}
              <div className="grid grid-cols-1 gap-8 px-6 py-8 sm:px-10 lg:grid-cols-2 lg:gap-14">
                {/* Left Magazine Page */}
                <div className="space-y-5">
                  <div className="flex items-start gap-4 border-b border-[#ebe4da] pb-4">
                    <img
                      src={photo2}
                      alt="Mizpah R"
                      className="h-16 w-16 shrink-0 rounded-md border border-[#d6c9b8] object-cover"
                    />
                    <div className="text-xs leading-relaxed text-[#5c4838]">
                      <p className="font-extrabold text-[#1f140c]">Mizpah R</p>
                      <p>Assistant Professor &amp; Doctoral Scholar in English Literature.</p>
                      <p className="mt-0.5 font-mono text-[10px] font-bold uppercase text-[#be123c]">
                        {post.readTime} • {dateString}
                      </p>
                    </div>
                  </div>

                  <div className={`space-y-4 md:columns-2 md:gap-6 ${sizeClass} text-[#23140b]`}>
                    {leftBlocks.map((block, i) => (
                      <div key={i} className="break-inside-avoid-column pb-2">
                        <FormattedBlock block={block} dropCap={i === 0} />
                      </div>
                    ))}
                  </div>
                </div>

                {/* Right Magazine Page */}
                <div className="flex flex-col justify-between gap-6">
                  <div className={`space-y-4 md:columns-2 md:gap-6 ${sizeClass} text-[#23140b]`}>
                    {rightBlocks.map((block, i) => (
                      <div key={i} className="break-inside-avoid-column pb-2">
                        <FormattedBlock block={block} />
                      </div>
                    ))}
                  </div>

                  <div className="border-l-4 border-[#be123c] bg-[#f8ecec] p-5 text-[#2f161a]">
                    <p className="font-mono text-[11px] font-extrabold uppercase tracking-wider text-[#be123c]">
                      {calloutTitle}
                    </p>
                    <ul className="mt-2 space-y-1.5 text-sm leading-relaxed">
                      {calloutLines.map((line, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#be123c]" />
                          <span>{line}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* SPREAD 2+: Spotlight Collage + Circular Inset Photos + Tinted Sidebar */
            <div className="grid grid-cols-1 gap-8 px-6 py-8 sm:px-10 lg:grid-cols-2 lg:gap-14">
              {/* Left Page: Spotlight Photo Grid + Crimson Pill Badge + Columns */}
              <div className="space-y-5">
                <div className="grid grid-cols-12 gap-3">
                  <div className="relative col-span-8 overflow-hidden rounded-sm bg-[#2c1608]">
                    <img
                      src={photo2}
                      alt={`${post.title} spotlight`}
                      className="h-48 w-full object-cover sm:h-56"
                    />
                    <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full bg-[#be123c] px-3 py-1 text-[11px] font-extrabold text-white shadow">
                      ✦ Spotlight on {post.category}
                    </span>
                  </div>
                  <div className="col-span-4 flex flex-col justify-between gap-3">
                    <img
                      src={photo3}
                      alt="Magazine inset"
                      className="h-24 w-full rounded-sm object-cover sm:h-28"
                    />
                    <div className="flex justify-center">
                      <img
                        src={photo1}
                        alt="Circular inset"
                        className="h-20 w-20 rounded-full border-2 border-[#be123c] object-cover shadow"
                      />
                    </div>
                  </div>
                </div>

                <h3 className="font-sans text-2xl font-black tracking-tight text-[#be123c] sm:text-3xl">
                  {post.title}
                </h3>

                <div className={`space-y-4 md:columns-2 md:gap-6 ${sizeClass} text-[#23140b]`}>
                  {leftBlocks.map((block, i) => (
                    <div key={i} className="break-inside-avoid-column pb-2">
                      <FormattedBlock block={block} dropCap={i === 0} />
                    </div>
                  ))}
                </div>
              </div>

              {/* Right Page: Editorial Section + At-a-Glance Tinted Box + Media */}
              <div className="flex flex-col justify-between gap-6">
                <div className="space-y-5">
                  <div className="border-b-2 border-[#be123c] pb-2">
                    <p className="font-mono text-[11px] font-extrabold uppercase tracking-wider text-[#be123c]">
                      Continued Feature • Spread {spreadIndex + 1}
                    </p>
                  </div>

                  <div className={`space-y-4 md:columns-2 md:gap-6 ${sizeClass} text-[#23140b]`}>
                    {rightBlocks.map((block, i) => (
                      <div key={i} className="break-inside-avoid-column pb-2">
                        <FormattedBlock block={block} />
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="rounded-sm border-t-4 border-[#be123c] bg-[#f8ecec] p-5 text-[#2f161a]">
                    <p className="font-sans text-base font-black text-[#be123c]">{calloutTitle}</p>
                    <ul className="mt-2 space-y-1.5 text-sm leading-relaxed">
                      {calloutLines.map((line, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#be123c]" />
                          <span>{line}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <MediaLinksStrip
                    post={post}
                    onOpenLms={onOpenLms}
                    onCloseReader={onCloseReader}
                  />
                </div>
              </div>
            </div>
          )}

          {spreadIndex === 0 && (embedUrl || post.youtubeUrl || post.instagramUrl || post.websiteUrl) && (
            <div className="border-t border-[#e5dfd6] px-6 py-5 sm:px-10">
              {embedUrl && (
                <div className="mb-4 max-w-md overflow-hidden rounded-xl border border-[#d2c8bc] bg-black shadow-sm">
                  <div className="aspect-video w-full">
                    <iframe
                      src={embedUrl}
                      title={`${post.title} YouTube video`}
                      className="h-full w-full"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  </div>
                </div>
              )}
              <MediaLinksStrip
                post={post}
                onOpenLms={onOpenLms}
                onCloseReader={onCloseReader}
              />
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

export function resolvePostFontFamily(fontKey = 'sans') {
  switch (fontKey) {
    case 'serif':
      return '"Newsreader", Georgia, serif';
    case 'mono':
      return 'var(--font-mono)';
    case 'tamil-sans':
      return '"Noto Sans Tamil", "Plus Jakarta Sans", sans-serif';
    case 'tamil-serif':
      return '"Noto Serif Tamil", "Newsreader", serif';
    default:
      return 'var(--font-sans)';
  }
}

export function resolvePostTextSize(sizeKey = 'comfortable') {
  if (sizeKey === 'large') return 'text-lg sm:text-xl leading-relaxed';
  if (sizeKey === 'normal') return 'text-sm sm:text-base leading-relaxed';
  return 'text-base sm:text-[1.06rem] leading-[1.82]';
}

function renderInlineStyle(text = '', darkTheme = false) {
  const parts = String(text).split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong
          key={idx}
          className={`font-extrabold ${darkTheme ? 'text-amber-300' : 'text-[#180b04]'}`}
        >
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('*') && part.endsWith('*')) {
      return (
        <em key={idx} className={`italic ${darkTheme ? 'text-rose-200' : 'text-[#4e2712]'}`}>
          {part.slice(1, -1)}
        </em>
      );
    }
    return part;
  });
}

function FormattedBlock({ block, darkTheme = false, dropCap = false }) {
  const lines = String(block || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (!lines.length) return null;

  if (lines.every((l) => /^[-*•]\s+/.test(l))) {
    return (
      <ul className="list-disc space-y-2 ps-6">
        {lines.map((l, i) => (
          <li key={i}>{renderInlineStyle(l.replace(/^[-*•]\s+/, ''), darkTheme)}</li>
        ))}
      </ul>
    );
  }

  if (lines.every((l) => /^\d+\.\s+/.test(l))) {
    return (
      <ol className="list-decimal space-y-2 ps-6">
        {lines.map((l, i) => (
          <li key={i}>{renderInlineStyle(l.replace(/^\d+\.\s+/, ''), darkTheme)}</li>
        ))}
      </ol>
    );
  }

  if (lines.length === 1 && /^#{1,3}\s+/.test(lines[0])) {
    return (
      <h3
        className={`text-xl font-black tracking-tight sm:text-2xl ${
          darkTheme ? 'text-amber-200' : 'text-[#201106]'
        }`}
      >
        {renderInlineStyle(lines[0].replace(/^#{1,3}\s+/, ''), darkTheme)}
      </h3>
    );
  }

  if (lines.every((l) => /^>\s*/.test(l))) {
    return (
      <blockquote
        className={`rounded-e-xl border-s-4 px-4 py-3 italic ${
          darkTheme
            ? 'border-amber-400 bg-white/10 text-amber-100'
            : 'border-[#9f1239] bg-[#fff4e6] text-[#3f1c0b]'
        }`}
      >
        {renderInlineStyle(lines.map((l) => l.replace(/^>\s*/, '')).join(' '), darkTheme)}
      </blockquote>
    );
  }

  return (
    <p
      className={`whitespace-pre-line ${
        dropCap
          ? 'first-letter:float-left first-letter:me-3 first-letter:font-serif first-letter:text-5xl first-letter:font-bold first-letter:leading-[0.85] first-letter:text-[#7c1d1d]'
          : ''
      }`}
    >
      {renderInlineStyle(lines.join('\n'), darkTheme)}
    </p>
  );
}

function MediaLinksStrip({ post, darkTheme = false, onOpenLms, onCloseReader }) {
  if (!post.youtubeUrl && !post.instagramUrl && !post.websiteUrl) return null;
  return (
    <div
      className={`rounded-2xl border p-4 ${
        darkTheme
          ? 'border-amber-400/25 bg-white/5 text-amber-100'
          : 'border-[#dfd2c0] bg-[#f6efe3] text-[#251307]'
      }`}
    >
      <p
        className={`mb-2.5 font-mono text-[11px] font-extrabold uppercase tracking-wider ${
          darkTheme ? 'text-amber-300' : 'text-amber-900'
        }`}
      >
        Connected Videos, Social Posts &amp; External Websites
      </p>
      <div className="flex flex-wrap gap-2.5">
        {post.youtubeUrl && (
          <a
            href={normalizeExternalUrl(post.youtubeUrl)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full bg-rose-600 px-4 py-2 text-xs font-bold text-white no-underline hover:bg-rose-700"
          >
            <YouTubeIcon className="h-4 w-4" aria-hidden="true" />
            <span>{post.youtubeLabel || 'Watch on YouTube'}</span>
          </a>
        )}
        {post.instagramUrl && (
          <a
            href={normalizeExternalUrl(post.instagramUrl)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-amber-500 via-pink-600 to-purple-600 px-4 py-2 text-xs font-bold text-white no-underline"
          >
            <InstagramIcon className="h-4 w-4" aria-hidden="true" />
            <span>{post.instagramLabel || 'View on Instagram'}</span>
          </a>
        )}
        {post.websiteUrl && (
          <a
            href={
              post.websiteUrl.startsWith('#')
                ? post.websiteUrl
                : normalizeExternalUrl(post.websiteUrl)
            }
            onClick={(e) => {
              if (post.websiteUrl === '#lms' && onOpenLms) {
                e.preventDefault();
                onCloseReader();
                onOpenLms();
              }
            }}
            target={post.websiteUrl.startsWith('#') ? undefined : '_blank'}
            rel={post.websiteUrl.startsWith('#') ? undefined : 'noopener noreferrer'}
            className="inline-flex items-center gap-2 rounded-full bg-[#3f210e] px-4 py-2 text-xs font-bold text-white no-underline hover:bg-[#592f14]"
          >
            <Globe className="h-4 w-4" aria-hidden="true" />
            <span>{post.websiteLabel || 'Open External Website'}</span>
          </a>
        )}
      </div>
    </div>
  );
}

export default function BlogArticleReaderBody({
  post,
  blogMeta = null,
  styleMode = 'newspaper',
  embedUrl = '',
  onOpenLms,
  onCloseReader,
}) {
  const blocks = String(post.body || post.excerpt)
    .split(/\n\s*\n/)
    .filter(Boolean);
  const dateString = `${post.day || getDayNameFromIsoDate(post.date)}, ${formatReadableBlogDate(post.date)}`;
  const fontCss = resolvePostFontFamily(post.fontFamily);
  const sizeClass = resolvePostTextSize(post.fontSize);

  /* -------------------------------------------------------------
     STYLE 1: NEWSPAPER STYLE (Full-Page Broadsheet + Customizable Masthead)
     ------------------------------------------------------------- */
  if (styleMode === 'newspaper') {
    const mastheadSubtitle =
      post.newspaperSubtitle ||
      blogMeta?.newspaperSubtitle ||
      'The Mizpah Chronicle • Literary Broadsheet';
    const mastheadTitle =
      post.newspaperTitle || blogMeta?.newspaperTitle || 'The Newspaper';
    const mastheadByline =
      post.newspaperByline ||
      blogMeta?.newspaperByline ||
      'By Mizpah R • Assistant Professor & Doctoral Scholar';
    const mastheadRightTag =
      post.newspaperRightTag ||
      blogMeta?.newspaperRightTag ||
      'Full-Page Editorial Dispatch';
    const storyKicker = post.newspaperKicker || `Featured ${post.category} Story`;
    const noteTitle =
      post.newspaperNoteTitle || blogMeta?.newspaperNoteTitle || 'Editorial Note & Context';
    const noteText =
      post.newspaperNote ||
      blogMeta?.newspaperNote ||
      post.excerpt ||
      'Prepared in full-page Merinda broadsheet format for clear, distraction-free literary reading.';

    return (
      <div
        className="min-h-full w-full bg-[#fcf9f2] px-5 py-7 text-[#1f140c] sm:px-10 lg:px-16 lg:py-9"
        style={{ fontFamily: fontCss }}
      >
        {/* Broadsheet Masthead */}
        <div className="border-t-4 border-[#1f140c] pt-3">
          <div className="flex flex-wrap items-end justify-between gap-3 border-b-2 border-[#1f140c] pb-3">
            <div>
              <p className="font-mono text-[11px] font-extrabold uppercase tracking-[0.26em] text-[#9f1239]">
                {mastheadSubtitle}
              </p>
              <h1 className="mt-1 font-serif text-3xl font-black tracking-tight text-[#170e08] sm:text-5xl">
                {mastheadTitle}
              </h1>
            </div>
            <div className="rounded-md bg-[#f3e6cf] px-3.5 py-2 text-right font-mono text-[11px] font-bold uppercase tracking-wider text-[#3f210e]">
              <div>{post.category} Edition</div>
              <div className="text-[#9f1239]">{post.readTime}</div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#cabaa6] py-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#523827]">
            <span>{dateString}</span>
            <span>{mastheadByline}</span>
            <span>{mastheadRightTag}</span>
          </div>
        </div>

        {/* Balanced Top Lead Spread: Headline + Editorial Note (left) & Photograph (right) */}
        <div className="mt-7 grid grid-cols-1 items-stretch gap-8 border-b-2 border-[#cabaa6] pb-7 lg:grid-cols-12">
          <div className="flex flex-col justify-between gap-5 lg:col-span-7">
            <header>
              <p className="font-mono text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#9f1239]">
                {storyKicker}
              </p>
              <h2
                id="blog-reader-title"
                className="mt-2 font-serif text-3xl font-bold leading-[1.08] tracking-tight text-[#170e08] sm:text-5xl"
              >
                {post.title}
              </h2>
            </header>

            <div className="border-t-4 border-[#9f1239] bg-[#f3e6cf] p-5 text-[#2a170b]">
              <p className="font-mono text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#9f1239]">
                {noteTitle}
              </p>
              <p className="mt-2 font-serif text-base leading-relaxed">
                {noteText}
              </p>
              <div className="mt-3 border-t border-[#d8c3a3] pt-2.5 font-mono text-[11px] font-bold uppercase tracking-wider text-[#5b3822]">
                {post.category} • {dateString} • {post.readTime}
              </div>
            </div>
          </div>

          <figure className="flex flex-col justify-between lg:col-span-5">
            <div className="aspect-[16/10] w-full flex-1 overflow-hidden border border-[#bfa98e] bg-[#2c1608]">
              <img
                src={post.coverImage || './blog-arc-1.jpg'}
                alt={post.title}
                className="h-full w-full object-cover"
              />
            </div>
            <figcaption className="mt-2 border-b border-[#dccbb5] pb-2 font-mono text-[11px] text-[#6c513e]">
              FIG. 1 — Archival &amp; editorial photograph accompanying &ldquo;{post.title}&rdquo;.
            </figcaption>
          </figure>
        </div>

        {/* Full-Width Balanced Broadsheet Columns (Zero Empty Right Column) */}
        <div
          className={`mt-8 space-y-4 md:columns-2 xl:columns-3 md:gap-9 [column-rule:1px_solid_#dccbb5] ${sizeClass} text-[#23140b]`}
        >
          {blocks.map((block, i) => (
            <div key={i} className="break-inside-avoid-column pb-3">
              <FormattedBlock block={block} dropCap={i === 0} />
            </div>
          ))}
        </div>

        {embedUrl && (
          <div className="mt-8 max-w-md overflow-hidden rounded-xl border border-[#1f140c] bg-black shadow-sm">
            <div className="aspect-video w-full">
              <iframe
                src={embedUrl}
                title={`${post.title} YouTube video`}
                className="h-full w-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          </div>
        )}

        <div className="mt-8 border-t-2 border-[#1f140c] pt-6">
          <MediaLinksStrip
            post={post}
            onOpenLms={onOpenLms}
            onCloseReader={onCloseReader}
          />
        </div>
      </div>
    );
  }

  /* -------------------------------------------------------------
     STYLE 2: MAGAZINE SPREAD (Full-Page Interactive Flipbook)
     ------------------------------------------------------------- */
  if (styleMode === 'magazine' || styleMode === 'comic') {
    return (
      <MagazineSpreadReader
        post={post}
        blogMeta={blogMeta}
        blocks={blocks}
        dateString={dateString}
        fontCss={fontCss}
        sizeClass={sizeClass}
        embedUrl={embedUrl}
        onOpenLms={onOpenLms}
        onCloseReader={onCloseReader}
      />
    );
  }

  /* -------------------------------------------------------------
     STYLE 3: RESEARCH ARTICLE STYLE (Academic Monograph Sheet)
     ------------------------------------------------------------- */
  if (styleMode === 'research') {
    const researchHeaderTag =
      post.researchHeaderTag || blogMeta?.researchHeaderTag || 'Peer-Style Research Monograph';
    const researchByline =
      post.researchByline ||
      blogMeta?.researchByline ||
      'Mizpah R • Department of English, Manonmaniam Sundaranar University';
    const researchAbstractTitle =
      post.researchAbstractTitle || blogMeta?.researchAbstractTitle || 'Abstract';
    const researchAbstractText =
      post.researchAbstract || post.newspaperNote || post.excerpt || '';

    return (
      <div className="min-h-full w-full bg-white px-5 py-8 sm:px-10 lg:px-16" style={{ fontFamily: fontCss }}>
        <article className="w-full py-2">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#eadfd2] pb-3 font-mono text-xs text-[#6e513e]">
            <span className="inline-flex items-center gap-1.5 font-bold uppercase text-[#881337]">
              <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
              {researchHeaderTag}
            </span>
            <span>{dateString}</span>
          </div>

          <header className="mt-5 space-y-3">
            <h2
              id="blog-reader-title"
              className="font-serif text-2xl font-bold leading-snug text-[#1b1008] sm:text-4xl"
            >
              {post.title}
            </h2>
            <p className="text-xs font-bold text-[#7c3e1c]">
              {researchByline}
            </p>
          </header>

          {researchAbstractText && (
            <div className="mt-5 rounded-2xl border border-[#e3d4c3] bg-[#faf6f0] p-4">
              <p className="font-mono text-[11px] font-extrabold uppercase tracking-wider text-[#881337]">
                {researchAbstractTitle}
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-[#3a2417]">{researchAbstractText}</p>
            </div>
          )}

          <div className="my-6 aspect-[16/8] w-full overflow-hidden rounded-2xl border border-[#e3d4c3]">
            <img
              src={post.coverImage || './blog-arc-1.jpg'}
              alt={post.title}
              className="h-full w-full object-cover"
            />
          </div>

          <div className={`space-y-5 ${sizeClass} text-[#25160c]`}>
            {blocks.map((block, idx) => (
              <section key={idx} className="space-y-1.5">
                <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#8a6a54]">
                  § {idx + 1}. Analysis
                </p>
                <FormattedBlock block={block} />
              </section>
            ))}
          </div>

          <div className="mt-8">
            <MediaLinksStrip post={post} onOpenLms={onOpenLms} onCloseReader={onCloseReader} />
          </div>
        </article>
      </div>
    );
  }

  /* -------------------------------------------------------------
     STYLE 4: POETRY STYLE (Intimate Chapbook Verse Layout)
     ------------------------------------------------------------- */
  if (styleMode === 'poetry') {
    const poetryKicker = post.poetryKicker || `${post.category} • ${dateString}`;
    const poetryByline = post.poetryByline || blogMeta?.poetryByline || 'by Mizpah R';
    const poetryNote = post.poetryNote || '';

    return (
      <div className="min-h-full w-full bg-[#fffdf9] px-5 py-10 sm:px-10 lg:px-16" style={{ fontFamily: fontCss }}>
        <article className="w-full py-4 text-center">
          <p className="font-mono text-[11px] font-bold uppercase tracking-[0.24em] text-[#881337]">
            {poetryKicker}
          </p>

          <h2
            id="blog-reader-title"
            className="mt-4 font-serif text-3xl font-medium italic leading-tight text-[#251307] sm:text-4xl"
          >
            {post.title}
          </h2>

          <p className="mt-2 font-serif text-sm text-[#7a5b46]">{poetryByline}</p>
          {poetryNote && (
            <p className="mx-auto mt-3 max-w-xl font-serif text-sm italic leading-relaxed text-[#5a3b26]">
              {poetryNote}
            </p>
          )}
          <p aria-hidden="true" className="my-5 text-xl text-amber-700">
            ❦
          </p>

          <div className="mx-auto mb-8 aspect-[4/3] max-w-sm overflow-hidden rounded-3xl border border-[#e3d4c3] shadow-md">
            <img
              src={post.coverImage || './blog-arc-1.jpg'}
              alt={post.title}
              className="h-full w-full object-cover"
            />
          </div>

          <div className={`space-y-7 font-serif ${sizeClass} text-[#2e180b]`}>
            {blocks.map((block, idx) => (
              <div key={idx} className="whitespace-pre-line italic">
                <FormattedBlock block={block} />
              </div>
            ))}
          </div>

          <p aria-hidden="true" className="mt-8 text-lg text-amber-700">
            ❦
          </p>

          <div className="mt-8 text-left">
            <MediaLinksStrip post={post} onOpenLms={onOpenLms} onCloseReader={onCloseReader} />
          </div>
        </article>
      </div>
    );
  }

  /* -------------------------------------------------------------
     STYLE 5: MOVIE THEATER SCREEN (Dark Auditorium & Cinema Screen)
     ------------------------------------------------------------- */
  const movieMarqueeTitle =
    post.movieMarqueeTitle || blogMeta?.movieMarqueeTitle || 'Now Showing • Theater Screen Film Review';
  const movieReviewHeading =
    post.movieReviewHeading || blogMeta?.movieReviewHeading || 'Film Criticism & Audience Notes';
  const movieNoteText = post.movieNote || post.excerpt || '';

  return (
    <div
      className="min-h-full bg-[#09060c] px-4 py-8 text-[#f8f1e6] sm:px-8"
      style={{
        fontFamily: fontCss,
        backgroundImage:
          'radial-gradient(circle at 50% 18%, rgb(190 18 60 / 0.25) 0%, rgb(255 122 0 / 0.1) 28%, #08050a 70%)',
      }}
    >
      <div className="w-full space-y-7">
        {/* Marquee Top Header */}
        <div className="rounded-2xl border border-amber-400/35 bg-[#190a12] px-5 py-3 text-center shadow-[0_0_30px_rgba(255,122,0,0.18)]">
          <div className="flex flex-wrap items-center justify-center gap-2 font-mono text-[11px] font-extrabold uppercase tracking-[0.2em] text-amber-300">
            <Film className="h-4 w-4 text-rose-400" aria-hidden="true" />
            <span>{movieMarqueeTitle}</span>
            <span className="inline-flex items-center gap-0.5 text-amber-300">
              <Star className="h-3 w-3 fill-amber-300" aria-hidden="true" />
              <Star className="h-3 w-3 fill-amber-300" aria-hidden="true" />
              <Star className="h-3 w-3 fill-amber-300" aria-hidden="true" />
              <Star className="h-3 w-3 fill-amber-300" aria-hidden="true" />
            </span>
          </div>
        </div>

        {/* Theater Auditorium Stage with Velvet Curtain Edges & Glowing Cinema Screen */}
        <div className="relative flex items-stretch overflow-hidden rounded-3xl border-2 border-[#3c1927] bg-black shadow-[0_24px_80px_rgba(0,0,0,0.9)]">
          {/* Left Theater Curtain */}
          <div
            aria-hidden="true"
            className="hidden w-8 shrink-0 sm:block sm:w-12"
            style={{
              background:
                'repeating-linear-gradient(90deg, #4c0519 0px, #7f1d1d 8px, #3b0716 16px)',
            }}
          />

          {/* Glowing Cinema Projection Screen */}
          <div className="relative flex-1 bg-black">
            {embedUrl ? (
              <div className="aspect-video w-full">
                <iframe
                  src={embedUrl}
                  title={`${post.title} cinema screening`}
                  className="h-full w-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            ) : (
              <div className="relative aspect-video w-full overflow-hidden">
                <img
                  src={post.coverImage || './blog-hero.jpg'}
                  alt={post.title}
                  className="h-full w-full object-cover opacity-90"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-black/25"
                />
                <div className="absolute bottom-4 left-5 right-5 flex flex-wrap items-end justify-between gap-2">
                  <div>
                    <span className="rounded-full bg-rose-600 px-3 py-0.5 font-mono text-[10px] font-extrabold uppercase text-white">
                      {post.category} Screening
                    </span>
                    <p className="mt-1.5 text-lg font-extrabold text-white sm:text-2xl">
                      {post.title}
                    </p>
                  </div>
                  <span className="font-mono text-xs text-amber-200">{dateString}</span>
                </div>
              </div>
            )}
          </div>

          {/* Right Theater Curtain */}
          <div
            aria-hidden="true"
            className="hidden w-8 shrink-0 sm:block sm:w-12"
            style={{
              background:
                'repeating-linear-gradient(90deg, #3b0716 0px, #7f1d1d 8px, #4c0519 16px)',
            }}
          />
        </div>

        {/* Review Notes Below Theater Screen */}
        <article className="rounded-3xl border border-amber-400/25 bg-[#150f19]/95 p-6 shadow-2xl sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3 font-mono text-xs text-amber-200">
            <span className="inline-flex items-center gap-1.5 font-bold">
              <Sparkles className="h-3.5 w-3.5 text-[#ff7a00]" aria-hidden="true" />
              {movieReviewHeading}
            </span>
            <span>
              {dateString} • {post.readTime}
            </span>
          </div>

          <h2 id="blog-reader-title" className="mt-4 text-2xl font-extrabold leading-tight text-white sm:text-3xl">
            {post.title}
          </h2>

          {movieNoteText && (
            <p className="mt-2.5 border-s-4 border-[#be123c] ps-3.5 text-sm italic text-rose-100">
              {movieNoteText}
            </p>
          )}

          <div className={`mt-5 space-y-4 ${sizeClass} text-[#efe5d8]`}>
            {blocks.map((block, idx) => (
              <FormattedBlock key={idx} block={block} darkTheme />
            ))}
          </div>

          <div className="mt-7">
            <MediaLinksStrip
              post={post}
              darkTheme
              onOpenLms={onOpenLms}
              onCloseReader={onCloseReader}
            />
          </div>
        </article>
      </div>
    </div>
  );
}
