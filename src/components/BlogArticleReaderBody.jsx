import { motion } from 'framer-motion';
import { BookOpen, Film, Globe, Sparkles, Star } from 'lucide-react';
import { formatReadableBlogDate, getDayNameFromIsoDate } from '../data/blogData';
import { normalizeExternalUrl } from '../utils/imageUpload';
import { InstagramIcon, YouTubeIcon } from './SocialBrandIcons';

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
     STYLE 1: NEWSPAPER STYLE (Full-Page Broadsheet + Merinda Editorial)
     ------------------------------------------------------------- */
  if (styleMode === 'newspaper') {
    const leadBlocks = blocks.slice(0, Math.max(2, Math.ceil(blocks.length * 0.6)));
    const tailBlocks = blocks.slice(leadBlocks.length);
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
                The Mizpah Chronicle • Merinda Literary Broadsheet
              </p>
              <h1 className="mt-1 font-serif text-3xl font-black tracking-tight text-[#170e08] sm:text-5xl">
                The Newspaper
              </h1>
            </div>
            <div className="rounded-md bg-[#f3e6cf] px-3.5 py-2 text-right font-mono text-[11px] font-bold uppercase tracking-wider text-[#3f210e]">
              <div>{post.category} Edition</div>
              <div className="text-[#9f1239]">{post.readTime}</div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#cabaa6] py-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#523827]">
            <span>{dateString}</span>
            <span>By Mizpah R • Assistant Professor &amp; Doctoral Scholar</span>
            <span>Full-Page Editorial Dispatch</span>
          </div>
        </div>

        {/* Full-Page Broadsheet Spread (Main Columns + Editorial Photo & Sand Callout Sidebar) */}
        <div className="mt-7 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <header className="border-b-2 border-[#e3d4c3] pb-5">
              <p className="font-mono text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#9f1239]">
                Featured {post.category} Story
              </p>
              <h2
                id="blog-reader-title"
                className="mt-2 font-serif text-3xl font-bold leading-[1.08] tracking-tight text-[#170e08] sm:text-5xl"
              >
                {post.title}
              </h2>
              {post.excerpt && (
                <p className="mt-3 font-serif text-lg italic leading-relaxed text-[#4b3526] sm:text-xl">
                  {post.excerpt}
                </p>
              )}
            </header>

            <div
              className={`mt-6 space-y-4 md:columns-2 md:gap-8 [column-rule:1px_solid_#dccbb5] ${sizeClass} text-[#23140b]`}
            >
              {leadBlocks.map((block, i) => (
                <div key={i} className="break-inside-avoid-column pb-3">
                  <FormattedBlock block={block} dropCap={i === 0} />
                </div>
              ))}
            </div>
          </div>

          {/* Right Broadsheet Column: Editorial Photo + Warm Sand Highlight Box */}
          <aside className="space-y-6 border-t border-[#cabaa6] pt-6 lg:col-span-4 lg:border-s lg:border-t-0 lg:ps-8 lg:pt-0">
            <figure>
              <div className="aspect-[4/3] w-full overflow-hidden border border-[#bfa98e] bg-[#2c1608]">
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

            <div className="border-t-4 border-[#9f1239] bg-[#f3e6cf] p-5 text-[#2a170b]">
              <p className="font-mono text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#9f1239]">
                Editorial Note &amp; Context
              </p>
              <p className="mt-2 font-serif text-base leading-relaxed">
                {post.excerpt ||
                  'Prepared in full-page Merinda broadsheet format for clear, distraction-free literary reading.'}
              </p>
              <div className="mt-4 border-t border-[#d8c3a3] pt-3 font-mono text-[11px] font-bold uppercase tracking-wider text-[#5b3822]">
                {post.category} • {dateString}
              </div>
            </div>

            {embedUrl && (
              <div className="overflow-hidden border border-[#1f140c] bg-black">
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
          </aside>
        </div>

        {tailBlocks.length > 0 && (
          <div
            className={`mt-8 space-y-4 border-t border-[#cabaa6] pt-7 md:columns-2 lg:columns-3 md:gap-8 [column-rule:1px_solid_#dccbb5] ${sizeClass} text-[#23140b]`}
          >
            {tailBlocks.map((block, i) => (
              <div key={i} className="break-inside-avoid-column pb-3">
                <FormattedBlock block={block} />
              </div>
            ))}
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
     STYLE 2: COMIC STYLE (Speech Bubbles, Panels & Action Tags)
     ------------------------------------------------------------- */
  if (styleMode === 'comic') {
    const bubbleStyles = [
      'bg-white border-[#1b1008]',
      'bg-[#fffbeb] border-[#1b1008]',
      'bg-[#fff1f2] border-[#1b1008]',
    ];
    return (
      <div
        className="min-h-full w-full space-y-6 px-5 py-8 sm:px-10 lg:px-16"
        style={{
          fontFamily: fontCss,
          backgroundImage: 'radial-gradient(rgb(37 19 7 / 0.08) 1px, transparent 1px)',
          backgroundSize: '14px 14px',
        }}
      >
        {/* Skewed Comic Issue Splash */}
        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          className="relative overflow-hidden rounded-2xl border-[3px] border-[#1b1008] bg-[#3a1e0c] shadow-[7px_7px_0_#1b1008]"
        >
          <span className="absolute left-4 top-4 z-10 -rotate-3 rounded-lg border-2 border-[#1b1008] bg-amber-300 px-3 py-1 font-mono text-xs font-black uppercase text-[#1b1008] shadow-[3px_3px_0_#1b1008]">
            POW! • {post.category}
          </span>
          <div className="aspect-[16/8] w-full overflow-hidden">
            <img
              src={post.coverImage || './blog-arc-1.jpg'}
              alt={post.title}
              className="h-full w-full object-cover"
            />
          </div>
          <div className="border-t-[3px] border-[#1b1008] bg-amber-300 px-4 py-2 font-mono text-xs font-black uppercase text-[#1b1008]">
            COMIC ISSUE • {dateString} • {post.readTime}
          </div>
        </motion.div>

        {/* Comic Title Caption */}
        <header className="rounded-2xl border-[3px] border-[#1b1008] bg-white p-6 shadow-[6px_6px_0_#1b1008]">
          <h2 id="blog-reader-title" className="text-2xl font-black leading-tight text-[#1b1008] sm:text-4xl">
            {post.title}
          </h2>
          {post.excerpt && (
            <p className="mt-3 rounded-xl border-2 border-dashed border-[#1b1008] bg-amber-50 p-3 text-sm font-bold italic text-[#402310]">
              &ldquo;{post.excerpt}&rdquo;
            </p>
          )}
        </header>

        {/* Speech Bubbles & Comic Panels */}
        <div className={`space-y-7 ${sizeClass} text-[#1b1008]`}>
          {blocks.map((block, idx) => {
            const alignRight = idx % 2 === 1;
            return (
              <motion.article
                key={idx}
                initial={{ opacity: 0, y: 36, scale: 0.95, rotate: alignRight ? 1 : -1 }}
                whileInView={{ opacity: 1, y: 0, scale: 1, rotate: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ type: 'spring', stiffness: 220, damping: 20 }}
                className={`relative rounded-3xl border-[3px] ${bubbleStyles[idx % bubbleStyles.length]} p-6 shadow-[6px_6px_0_#1b1008]`}
              >
                <div className="mb-2 flex items-center justify-between">
                  <span className="rounded-md border-2 border-[#1b1008] bg-amber-300 px-2 py-0.5 font-mono text-[10px] font-black text-[#1b1008]">
                    PANEL {String(idx + 1).padStart(2, '0')}
                  </span>
                  <span className="font-mono text-[10px] font-extrabold uppercase text-rose-700">
                    {alignRight ? 'Reply Bubble' : 'Narrative Bubble'}
                  </span>
                </div>
                <FormattedBlock block={block} />
                {/* Speech Bubble Tail */}
                <span
                  aria-hidden="true"
                  className={`absolute -bottom-3.5 ${
                    alignRight ? 'right-10' : 'left-10'
                  } h-6 w-6 rotate-45 border-b-[3px] border-r-[3px] border-[#1b1008] bg-inherit`}
                />
              </motion.article>
            );
          })}
        </div>

        <MediaLinksStrip post={post} onOpenLms={onOpenLms} onCloseReader={onCloseReader} />
      </div>
    );
  }

  /* -------------------------------------------------------------
     STYLE 3: RESEARCH ARTICLE STYLE (Academic Monograph Sheet)
     ------------------------------------------------------------- */
  if (styleMode === 'research') {
    return (
      <div className="min-h-full w-full bg-white px-5 py-8 sm:px-10 lg:px-16" style={{ fontFamily: fontCss }}>
        <article className="w-full py-2">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#eadfd2] pb-3 font-mono text-xs text-[#6e513e]">
            <span className="inline-flex items-center gap-1.5 font-bold uppercase text-[#881337]">
              <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
              Peer-Style Research Monograph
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
              Mizpah R • Department of English, Manonmaniam Sundaranar University
            </p>
          </header>

          {post.excerpt && (
            <div className="mt-5 rounded-2xl border border-[#e3d4c3] bg-[#faf6f0] p-4">
              <p className="font-mono text-[11px] font-extrabold uppercase tracking-wider text-[#881337]">
                Abstract
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-[#3a2417]">{post.excerpt}</p>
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
    return (
      <div className="min-h-full w-full bg-[#fffdf9] px-5 py-10 sm:px-10 lg:px-16" style={{ fontFamily: fontCss }}>
        <article className="w-full py-4 text-center">
          <p className="font-mono text-[11px] font-bold uppercase tracking-[0.24em] text-[#881337]">
            {post.category} • {dateString}
          </p>

          <h2
            id="blog-reader-title"
            className="mt-4 font-serif text-3xl font-medium italic leading-tight text-[#251307] sm:text-4xl"
          >
            {post.title}
          </h2>

          <p className="mt-2 font-serif text-sm text-[#7a5b46]">by Mizpah R</p>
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
            <span>Now Showing • Theater Screen Film Review</span>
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
              Film Criticism &amp; Audience Notes
            </span>
            <span>
              {dateString} • {post.readTime}
            </span>
          </div>

          <h2 id="blog-reader-title" className="mt-4 text-2xl font-extrabold leading-tight text-white sm:text-3xl">
            {post.title}
          </h2>

          {post.excerpt && (
            <p className="mt-2.5 border-s-4 border-[#be123c] ps-3.5 text-sm italic text-rose-100">
              {post.excerpt}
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
