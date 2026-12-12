import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  Camera,
  Clock,
  Cog,
  Compass,
  Edit3,
  ExternalLink,
  Feather,
  FileText,
  Globe,
  ImagePlus,
  Layers,
  Pause,
  Play,
  Plus,
  RotateCcw,
  RotateCw,
  Save,
  Search,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  BLOG_CATEGORY_BUTTONS,
  INITIAL_BLOG_DATA,
  formatReadableBlogDate,
  getDayNameFromIsoDate,
} from '../data/blogData';
import { mergePortfolioResearchArticles } from '../data/researchArticleSynopses';
import {
  compressAndReadImageFile,
  getYouTubeEmbedUrl,
  normalizeExternalUrl,
} from '../utils/imageUpload';
import { playGearOpenChime, playGearTickSound } from '../lms/soundEffects';
import { postSlug } from '../site';
import { InstagramIcon, YouTubeIcon } from './SocialBrandIcons';

function scrollToSection(event, id) {
  event.preventDefault();
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function SocialBadgeIcon({ platform = '' }) {
  const lower = platform.toLowerCase();
  if (lower.includes('youtube')) return <YouTubeIcon className="h-4 w-4 text-rose-500" aria-hidden="true" />;
  if (lower.includes('insta')) return <InstagramIcon className="h-4 w-4 text-pink-500" aria-hidden="true" />;
  return <Globe className="h-4 w-4 text-amber-700" aria-hidden="true" />;
}

/** Generate clean geometric gear teeth points centered at (cx, cy) */
function buildGearPath(cx, cy, innerR, outerR, teethCount = 36) {
  const points = [];
  const step = (Math.PI * 2) / teethCount;
  for (let i = 0; i < teethCount; i += 1) {
    const a0 = i * step;
    const a1 = a0 + step * 0.25;
    const a2 = a0 + step * 0.5;
    const a3 = a0 + step * 0.75;
    points.push(`${(cx + innerR * Math.cos(a0)).toFixed(1)},${(cy + innerR * Math.sin(a0)).toFixed(1)}`);
    points.push(`${(cx + outerR * Math.cos(a1)).toFixed(1)},${(cy + outerR * Math.sin(a1)).toFixed(1)}`);
    points.push(`${(cx + outerR * Math.cos(a2)).toFixed(1)},${(cy + outerR * Math.sin(a2)).toFixed(1)}`);
    points.push(`${(cx + innerR * Math.cos(a3)).toFixed(1)},${(cy + innerR * Math.sin(a3)).toFixed(1)}`);
  }
  return `M${points[0]} L${points.slice(1).join(' L')} Z`;
}

const GEAR_RING_PATH = buildGearPath(550, 540, 418, 434, 48);

function getShortestCircularOffset(index, activeIndex, total) {
  if (total <= 1) return 0;
  let diff = (index - activeIndex) % total;
  if (diff < 0) diff += total;
  if (diff > total / 2) diff -= total;
  return diff;
}

export default function BlogPage({
  blogData,
  portfolioData,
  activePostSlug,
  onSelectPost,
  onOpenEditor,
  onUpdateBlogHeroImage,
  onUpdateArticleCustomBody,
  onUpdatePostImage,
  onDeletePost,
  onNavigateSection,
  onOpenLms,
}) {
  const blog = blogData || INITIAL_BLOG_DATA;
  const posts = useMemo(() => blog.posts || [], [blog.posts]);
  const dialPosts = posts.length > 0 ? posts : INITIAL_BLOG_DATA.posts;
  const socialChannels = blog.socialChannels || [];

  const allResearchArticles = useMemo(
    () => mergePortfolioResearchArticles(portfolioData, blog.articleCustomBodies || {}),
    [portfolioData, blog.articleCustomBodies]
  );

  const [selectedCategory, setSelectedCategory] = useState('All');
  const [researchSubFilter, setResearchSubFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  // The open essay comes from the page address, so each essay has its own link
  const activePost = activePostSlug
    ? dialPosts.find((p) => postSlug(p) === activePostSlug) || null
    : null;
  const setActivePost = onSelectPost;
  const [activeResearchArticle, setActiveResearchArticle] = useState(null);
  const [editingArticleMode, setEditingArticleMode] = useState(false);
  const [articleDraft, setArticleDraft] = useState({ abstract: '', fullText: '' });
  const [uploadNotice, setUploadNotice] = useState('');

  // Clockwork dial state
  const [activeDialIndex, setActiveDialIndex] = useState(0);
  const [gearStepCount, setGearStepCount] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [clockRunning, setClockRunning] = useState(true);
  const [isMobileViewport, setIsMobileViewport] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 640 : false
  );

  const readerDialogRef = useRef(null);
  const articleDialogRef = useRef(null);
  const dragStartXRef = useRef(null);
  const didDragRef = useRef(false);

  useEffect(() => {
    const onResize = () => setIsMobileViewport(window.innerWidth < 640);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    if (activeDialIndex >= dialPosts.length) {
      setActiveDialIndex(0);
    }
  }, [activeDialIndex, dialPosts.length]);

  useEffect(() => {
    if (activePostSlug) {
      const idx = dialPosts.findIndex((p) => postSlug(p) === activePostSlug);
      if (idx >= 0) setActiveDialIndex(idx);
    }
  }, [activePostSlug, dialPosts]);

  useEffect(() => {
    const dialog = readerDialogRef.current;
    if (!dialog) return;
    if (activePost && !dialog.open) dialog.showModal();
    else if (!activePost && dialog.open) dialog.close();
  }, [activePost]);

  useEffect(() => {
    const dialog = articleDialogRef.current;
    if (!dialog) return;
    if (activeResearchArticle && !dialog.open) dialog.showModal();
    else if (!activeResearchArticle && dialog.open) dialog.close();
  }, [activeResearchArticle]);

  const openResearchArticlesView = () => {
    setSelectedCategory('Research Article');
    setSearchQuery('');
    const el = document.getElementById('blog-essays-archive');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const openArticleReader = (article) => {
    if (soundEnabled) playGearOpenChime();
    setEditingArticleMode(false);
    setArticleDraft({
      abstract: article.abstract || '',
      fullText: article.fullText || '',
    });
    setActiveResearchArticle(article);
  };

  const stepDial = useCallback(
    (delta, playSound = true) => {
      if (dialPosts.length <= 1) return;
      setActiveDialIndex((prev) => (prev + delta + dialPosts.length) % dialPosts.length);
      setGearStepCount((prev) => {
        const next = prev + delta;
        if (playSound && soundEnabled) {
          playGearTickSound(next);
        }
        return next;
      });
    },
    [dialPosts.length, soundEnabled]
  );

  // Automatic gentle clock tick when enabled and reader is closed
  useEffect(() => {
    if (!clockRunning || activePost || dialPosts.length <= 1) return undefined;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return undefined;

    const timer = window.setInterval(() => {
      stepDial(1, true);
    }, 3400);
    return () => window.clearInterval(timer);
  }, [clockRunning, activePost, dialPosts.length, stepDial]);

  const handleTouchDialCard = (post, index) => {
    if (didDragRef.current) return;
    const offset = getShortestCircularOffset(index, activeDialIndex, dialPosts.length);
    setActiveDialIndex(index);
    setGearStepCount((prev) => prev + (offset !== 0 ? offset : 1));
    if (soundEnabled) {
      playGearOpenChime();
    }
    setActivePost(post);
  };

  const handleDialPointerDown = (e) => {
    if (e.target.closest('label, input, button')) return;
    dragStartXRef.current = e.clientX;
    didDragRef.current = false;
  };

  const handleDialPointerMove = (e) => {
    if (dragStartXRef.current === null) return;
    const deltaX = e.clientX - dragStartXRef.current;
    if (Math.abs(deltaX) >= 48) {
      didDragRef.current = true;
      stepDial(deltaX > 0 ? -1 : 1, true);
      dragStartXRef.current = e.clientX;
    }
  };

  const handleDialPointerUp = () => {
    dragStartXRef.current = null;
    setTimeout(() => {
      didDragRef.current = false;
    }, 40);
  };

  const categories = useMemo(() => {
    const cats = new Set(['All', ...BLOG_CATEGORY_BUTTONS]);
    posts.forEach((p) => {
      if (p.category) cats.add(p.category);
    });
    return Array.from(cats);
  }, [posts]);

  const filteredResearchArticles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allResearchArticles.filter((art) => {
      const groupMatch =
        researchSubFilter === 'All' ||
        (researchSubFilter === 'Journals' && art.group === 'Journal Article') ||
        (researchSubFilter === 'Chapters' &&
          (art.group.includes('Chapter') || art.group.includes('Proceeding')) &&
          !art.group.includes('ICSSR')) ||
        (researchSubFilter === 'ICSSR' &&
          (art.group.includes('ICSSR') || art.group.includes('Creative')));
      if (!groupMatch) return false;
      if (!q) return true;
      return `${art.title} ${art.authors} ${art.venue} ${art.abstract} ${art.year} ${(art.tags || []).join(' ')}`
        .toLowerCase()
        .includes(q);
    });
  }, [allResearchArticles, researchSubFilter, searchQuery]);

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return posts.filter((post) => {
      const catMatch = selectedCategory === 'All' || post.category === selectedCategory;
      if (!catMatch) return false;
      if (!q) return true;
      return `${post.title} ${post.excerpt} ${post.category} ${post.day || ''} ${post.date || ''} ${post.body}`
        .toLowerCase()
        .includes(q);
    });
  }, [posts, selectedCategory, searchQuery]);

  const showTempNotice = (msg) => {
    setUploadNotice(msg);
    setTimeout(() => setUploadNotice(''), 2800);
  };

  const handleQuickImageUpload = async (file, callback, label) => {
    if (!file || !callback) return;
    try {
      const dataUrl = await compressAndReadImageFile(file, 1200, 0.85);
      callback(dataUrl);
      showTempNotice(`${label} updated!`);
    } catch (err) {
      showTempNotice(err?.message || 'Unable to process image.');
    }
  };

  const latestPost = posts[0] || dialPosts[0];
  const centerDialPost = dialPosts[activeDialIndex % dialPosts.length] || latestPost;
  const activeEmbedUrl = activePost ? getYouTubeEmbedUrl(activePost.youtubeUrl) : '';
  const dialAngleDegrees = gearStepCount * 15;

  return (
    <section
      id="blog"
      tabIndex={-1}
      className="mx-auto max-w-7xl px-4 pb-16 pt-4 sm:px-6 lg:px-8"
    >
      {/* Editorial Frame matching Attached Terracotta + Ivory Clockwork Design */}
      <div
        className="overflow-hidden rounded-[2rem] shadow-2xl"
        style={{
          border: '1px solid rgb(214 180 148 / 0.35)',
          backgroundColor: '#fbf7f0',
        }}
      >
        {/* 1. Micro Promo Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#eadfd2] bg-[#fcf9f4] px-4 py-2 text-center text-[11px] font-semibold text-[#5a3b26] sm:px-8">
          <div className="mx-auto flex flex-wrap items-center justify-center gap-2">
            <span>{blog.promoBanner}</span>
            {onOpenEditor && (
              <button
                type="button"
                onClick={() => onOpenEditor('posts')}
                className="inline-flex items-center gap-1 font-extrabold text-[#3d200d] underline decoration-amber-700/50 underline-offset-2 cursor-pointer"
              >
                <span>Write / Edit Post</span>
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </button>
            )}
          </div>
          {uploadNotice && (
            <span
              role="status"
              className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-900"
            >
              {uploadNotice}
            </span>
          )}
        </div>

        {/* 2. Upper Warm Espresso / Amber Editorial Hero */}
        <div
          className="relative overflow-hidden text-[#fff9f2]"
          style={{ backgroundColor: '#3a1e0c' }}
        >
          <img
            src={blog.heroImage || './blog-hero.jpg'}
            alt="Mizpah R literary blog atmospheric portrait"
            fetchPriority="high"
            decoding="async"
            className="absolute inset-0 h-full w-full object-cover object-right opacity-90"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(95deg, rgb(42 20 8 / 0.96) 0%, rgb(68 33 12 / 0.88) 42%, rgb(118 65 28 / 0.42) 72%, rgb(58 30 12 / 0.22) 100%)',
            }}
          />

          <div className="relative z-10 px-5 pb-10 pt-5 sm:px-10 sm:pb-12 sm:pt-6">
            {/* Inner Mini Header */}
            <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4 text-xs">
              <div className="flex flex-wrap items-center gap-4 text-[#f3e3d3]">
                <button
                  type="button"
                  onClick={() => onNavigateSection && onNavigateSection('home')}
                  className="font-semibold hover:text-white cursor-pointer"
                >
                  Portfolio Home
                </button>
                <a
                  href="#blog-clock-dial"
                  onClick={(e) => scrollToSection(e, 'blog-clock-dial')}
                  className="font-semibold text-[#f3e3d3] no-underline hover:text-white"
                >
                  Clockwork Dial
                </a>
                <a
                  href="#blog-essays-archive"
                  onClick={(e) => scrollToSection(e, 'blog-essays-archive')}
                  className="font-semibold text-[#f3e3d3] no-underline hover:text-white"
                >
                  All Essays
                </a>
                <a
                  href="#blog-social-hub"
                  onClick={(e) => scrollToSection(e, 'blog-social-hub')}
                  className="font-semibold text-[#f3e3d3] no-underline hover:text-white"
                >
                  Social &amp; Media
                </a>
              </div>

              <div className="flex items-center gap-2 text-sm font-extrabold tracking-tight text-white">
                <Feather className="h-4 w-4 text-amber-300" aria-hidden="true" />
                <span>mizpah journal</span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {onOpenEditor && (
                  <button
                    type="button"
                    onClick={() => onOpenEditor('posts')}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#fffaf3] px-3.5 py-1.5 text-xs font-extrabold text-[#2e1608] shadow transition-transform hover:scale-[1.03] cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Write Essay</span>
                  </button>
                )}

                {onOpenEditor && (
                  <button
                    type="button"
                    onClick={() => onOpenEditor('social')}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-black/20 px-3.5 py-1.5 text-xs font-bold text-white backdrop-blur-md hover:bg-black/35 cursor-pointer"
                  >
                    <Edit3 className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                    <span>Edit &amp; Links</span>
                  </button>
                )}
              </div>
            </div>

            {/* Main Editorial Hero Content */}
            <div className="max-w-xl space-y-5 py-2 sm:py-4">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-black/25 px-3.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#fce8d5] backdrop-blur-md">
                <Sparkles className="h-3 w-3 text-amber-300" aria-hidden="true" />
                <span>{blog.badgeText}</span>
              </div>

              <h1 className="text-3xl font-extrabold leading-[1.08] tracking-tight text-white sm:text-5xl text-balance">
                {blog.heroTitle}
              </h1>

              <p className="max-w-lg text-sm leading-relaxed text-[#f1dfd0] sm:text-base">
                {blog.heroSubtitle}
              </p>

              {/* Hero CTAs + Upload Banner Photo */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                {latestPost && (
                  <button
                    type="button"
                    onClick={() => {
                      if (soundEnabled) playGearOpenChime();
                      setActivePost(latestPost);
                    }}
                    className="inline-flex min-h-11 items-center gap-2.5 rounded-full bg-[#fffaf3] py-1.5 pl-5 pr-2 text-xs font-extrabold text-[#2c1507] shadow-lg transition-transform hover:scale-[1.02] cursor-pointer sm:text-sm"
                  >
                    <span>Read Latest Essay</span>
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#3f200d] text-white">
                      <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={openResearchArticlesView}
                  className="inline-flex min-h-11 items-center gap-2 rounded-full border border-amber-300/60 bg-amber-500/25 px-4 py-2 text-xs font-extrabold text-amber-100 backdrop-blur-md hover:bg-amber-500/40 cursor-pointer"
                >
                  <FileText className="h-3.5 w-3.5 text-amber-200" aria-hidden="true" />
                  <span>Research Article ({allResearchArticles.length})</span>
                </button>

                {onOpenEditor && (
                  <button
                    type="button"
                    onClick={() => onOpenEditor('hero')}
                    className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/30 bg-white/10 px-4 py-2 text-xs font-bold text-white backdrop-blur-md hover:bg-white/20 cursor-pointer"
                  >
                    <Edit3 className="h-3.5 w-3.5 text-amber-200" aria-hidden="true" />
                    <span>Edit Blog Page</span>
                  </button>
                )}

                {onOpenEditor && (
                  <label className="inline-flex min-h-11 items-center gap-2 rounded-full border border-amber-300/45 bg-amber-950/55 px-4 py-2 text-xs font-bold text-amber-100 backdrop-blur-md hover:bg-amber-900/70 cursor-pointer">
                    <Camera className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                    <span>Upload Hero Image</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        e.target.value = '';
                        handleQuickImageUpload(f, onUpdateBlogHeroImage, 'Blog Hero Image');
                      }}
                      className="sr-only"
                      aria-label="Upload new Blog Hero banner image"
                    />
                  </label>
                )}
              </div>
            </div>

            {/* Bottom Strip inside Hero */}
            <div className="mt-10 grid items-end gap-5 lg:grid-cols-12">
              <div className="grid gap-3 sm:grid-cols-3 lg:col-span-7">
                {(blog.heroPillars || []).map((pillar, idx) => (
                  <div
                    key={pillar.title}
                    className="rounded-2xl border border-white/20 bg-black/25 p-3.5 backdrop-blur-md"
                  >
                    <div className="flex items-start gap-2.5">
                      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/20 bg-white/10 text-amber-200">
                        {idx === 0 ? (
                          <Feather className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : idx === 1 ? (
                          <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                      </span>
                      <div>
                        <p className="text-xs font-extrabold text-white">{pillar.title}</p>
                        <p className="mt-0.5 text-[11px] leading-snug text-[#ead7c5]">
                          {pillar.subtitle}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="rounded-2xl border border-white/25 bg-[#3b2313]/65 p-4 backdrop-blur-md lg:col-span-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-bold text-[#f9eadc]">{blog.moodPrompt}</p>
                  <button
                    type="button"
                    onClick={openResearchArticlesView}
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold transition-colors cursor-pointer ${
                      selectedCategory === 'Research Article'
                        ? 'bg-amber-300 text-[#2e1608]'
                        : 'bg-amber-400/25 text-amber-100 border border-amber-300/45 hover:bg-amber-400/40'
                    }`}
                  >
                    <FileText className="h-3 w-3" aria-hidden="true" />
                    <span>Research Article</span>
                  </button>
                </div>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {categories.map((cat) => {
                    const active = selectedCategory === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => {
                          setSelectedCategory(cat);
                          const el = document.getElementById('blog-essays-archive');
                          if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        }}
                        className={`rounded-full border px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer ${
                          active
                            ? 'border-amber-200 bg-[#fffaf3] text-[#2e1608]'
                            : 'border-white/20 bg-white/10 text-[#f5e7d8] hover:bg-white/20'
                        }`}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>
                <p className="mt-3 rounded-xl border border-white/15 bg-black/25 px-3 py-2 text-[11px] italic leading-relaxed text-[#f1dfd0]">
                  {blog.moodQuote}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* 3. Lower Warm Ivory Clockwork & Gear-Driven Rotatable Card Showcase */}
        <div
          id="blog-clock-dial"
          className="relative overflow-hidden bg-[#fbf7f0] px-4 pb-14 pt-8 text-[#2d1709] sm:px-10 sm:pb-18 sm:pt-10"
        >
          {/* Clockwork Control Strip above the Rotating Wheel */}
          <div className="relative z-20 mx-auto mb-4 flex max-w-4xl flex-wrap items-center justify-between gap-2 rounded-full border border-[#e3d4c3] bg-white/85 px-3 py-1.5 shadow-xs backdrop-blur-xs sm:px-5">
            <div className="flex items-center gap-2 text-xs font-bold text-[#5a3b26]">
              <motion.span
                animate={{ rotate: dialAngleDegrees * 2 }}
                transition={{ type: 'spring', stiffness: 240, damping: 18 }}
                className="inline-flex text-amber-800"
              >
                <Cog className="h-4 w-4" aria-hidden="true" />
              </motion.span>
              <span className="hidden sm:inline">
                Clockwork Journal Dial — drag, rotate or touch any card to read
              </span>
              <span className="sm:hidden">Touch any card to read</span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => stepDial(-1, true)}
                aria-label="Rotate dial counter-clockwise"
                className="inline-flex h-8 items-center gap-1 rounded-full border border-[#d6c5b3] bg-[#faf4ec] px-2.5 text-[11px] font-bold text-[#3f210e] hover:bg-[#efe3d4] cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden md:inline">Prev</span>
              </button>

              <button
                type="button"
                onClick={() => stepDial(1, true)}
                aria-label="Rotate dial clockwise"
                className="inline-flex h-8 items-center gap-1 rounded-full border border-[#d6c5b3] bg-[#faf4ec] px-2.5 text-[11px] font-bold text-[#3f210e] hover:bg-[#efe3d4] cursor-pointer"
              >
                <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden md:inline">Next</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setClockRunning((r) => !r);
                  if (soundEnabled) playGearTickSound(gearStepCount + 1);
                }}
                aria-label={clockRunning ? 'Pause automatic clock ticking' : 'Start automatic clock ticking'}
                className={`inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-[11px] font-bold cursor-pointer ${
                  clockRunning
                    ? 'bg-[#3f210e] text-white'
                    : 'border border-[#d6c5b3] bg-white text-[#5a3b26]'
                }`}
              >
                {clockRunning ? (
                  <Pause className="h-3 w-3" aria-hidden="true" />
                ) : (
                  <Play className="h-3 w-3" aria-hidden="true" />
                )}
                <span>{clockRunning ? 'Clock On' : 'Paused'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const next = !soundEnabled;
                  setSoundEnabled(next);
                  if (next) playGearTickSound(0);
                }}
                aria-label={soundEnabled ? 'Mute mechanical gear sound' : 'Enable mechanical gear sound'}
                className="inline-flex h-8 items-center gap-1 rounded-full border border-[#d6c5b3] bg-white px-2.5 text-[11px] font-bold text-[#3f210e] hover:bg-[#f5ece0] cursor-pointer"
              >
                {soundEnabled ? (
                  <Volume2 className="h-3.5 w-3.5 text-amber-700" aria-hidden="true" />
                ) : (
                  <VolumeX className="h-3.5 w-3.5 text-[#8a6c56]" aria-hidden="true" />
                )}
                <span className="hidden sm:inline">{soundEnabled ? 'Gear Sound' : 'Muted'}</span>
              </button>
            </div>
          </div>

          {/* Rotating Animated Clock & Toothed Cogwheel Arc SVG */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-24 flex justify-center sm:top-24"
          >
            <motion.svg
              viewBox="0 0 1100 1080"
              className="h-auto w-[1080px] max-w-none opacity-90"
              fill="none"
              animate={{ rotate: dialAngleDegrees }}
              transition={{ type: 'spring', stiffness: 220, damping: 20, mass: 0.8 }}
              style={{ transformOrigin: '550px 540px' }}
            >
              {/* Soft Inner Clock Face Halo */}
              <circle cx="550" cy="540" r="415" fill="#ffffff" fillOpacity="0.72" />
              {/* Outer Watch Bezel Minute Ticks */}
              <circle
                cx="550"
                cy="540"
                r="458"
                stroke="#cbb7a3"
                strokeWidth="12"
                strokeDasharray="2 10"
              />
              {/* Mechanical Toothed Brass Gear Ring */}
              <path
                d={GEAR_RING_PATH}
                fill="#efe4d6"
                fillOpacity="0.55"
                stroke="#cbb7a3"
                strokeWidth="1.25"
              />
              {/* Subtle Radial Compass Spokes rotating with the Clock */}
              <g stroke="#e4d6c7" strokeWidth="1.2" strokeDasharray="4 6">
                <line x1="550" y1="82" x2="550" y2="998" />
                <line x1="92" y1="540" x2="1008" y2="540" />
                <line x1="226" y1="216" x2="874" y2="864" />
                <line x1="874" y1="216" x2="226" y2="864" />
              </g>
            </motion.svg>
          </div>

          {/* Interactive Rotatable Card Dial Stage */}
          <div
            role="region"
            aria-label="Rotatable clockwork blog cards"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'ArrowRight') {
                e.preventDefault();
                stepDial(1, true);
              } else if (e.key === 'ArrowLeft') {
                e.preventDefault();
                stepDial(-1, true);
              }
            }}
            onPointerDown={handleDialPointerDown}
            onPointerMove={handleDialPointerMove}
            onPointerUp={handleDialPointerUp}
            onPointerLeave={handleDialPointerUp}
            className="relative z-10 mx-auto h-[168px] max-w-5xl select-none touch-pan-y cursor-grab active:cursor-grabbing sm:h-[230px] md:h-[250px]"
          >
            {dialPosts.map((post, index) => {
              const offset = getShortestCircularOffset(index, activeDialIndex, dialPosts.length);
              const absOffset = Math.abs(offset);
              const isVisible = absOffset <= 2;

              // Calculate curved clock arc geometry around 12 o'clock
              const stepX = isMobileViewport ? 72 : 186;
              const xPos = offset * stepX;
              const yPos = absOffset === 0 ? 4 : absOffset === 1 ? (isMobileViewport ? 18 : 24) : (isMobileViewport ? 42 : 64);
              const rotateDeg = offset * (isMobileViewport ? 7 : 8.5);
              const scale = absOffset === 0 ? 1.09 : absOffset === 1 ? 0.93 : 0.8;
              const zIndex = 30 - absOffset * 5;
              const postDay = post.day || getDayNameFromIsoDate(post.date);

              return (
                <motion.div
                  key={post.id}
                  initial={false}
                  animate={{
                    x: xPos,
                    y: yPos,
                    rotate: rotateDeg,
                    scale,
                    opacity: isVisible ? (absOffset === 2 ? 0.88 : 1) : 0,
                  }}
                  transition={{
                    type: 'spring',
                    stiffness: 250,
                    damping: 22,
                    mass: 0.78,
                  }}
                  style={{
                    zIndex,
                    pointerEvents: isVisible ? 'auto' : 'none',
                  }}
                  onClick={() => handleTouchDialCard(post, index)}
                  role="button"
                  tabIndex={isVisible ? 0 : -1}
                  aria-label={`Open essay: ${post.title} (${postDay}, ${formatReadableBlogDate(post.date)})`}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleTouchDialCard(post, index);
                    }
                  }}
                  className={`group absolute left-1/2 top-2 -ml-[42px] aspect-square w-[84px] overflow-hidden rounded-2xl border-[3px] bg-[#ebd9c7] shadow-xl cursor-pointer sm:-ml-[72px] sm:w-[144px] md:-ml-[82px] md:w-[164px] ${
                    absOffset === 0
                      ? 'border-amber-400 ring-4 ring-amber-400/30 shadow-2xl'
                      : 'border-white hover:border-amber-200'
                  }`}
                >
                  <img
                    src={post.coverImage || './blog-arc-1.jpg'}
                    alt={post.title}
                    draggable={false}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />

                  {/* Subtle Day/Category Badge + Hover Upload Trigger */}
                  <div className="absolute inset-0 flex flex-col justify-between bg-gradient-to-t from-[#261105]/92 via-black/15 to-transparent p-1.5 sm:p-2.5">
                    <div className="flex items-start justify-between gap-1">
                      <span className="rounded-full bg-black/55 px-2 py-0.5 text-[9px] font-bold text-amber-100 backdrop-blur-xs sm:text-[10px]">
                        {post.category}
                      </span>

                      {onUpdatePostImage && (
                        <label
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1 rounded-full bg-white/95 px-1.5 py-0.5 text-[9px] font-extrabold text-[#2a1408] opacity-0 shadow transition-opacity group-hover:opacity-100 focus-within:opacity-100 cursor-pointer sm:px-2 sm:text-[10px]"
                          title={`Upload new cover photo for ${post.title}`}
                        >
                          <Camera className="h-2.5 w-2.5 text-amber-700 sm:h-3 sm:w-3" aria-hidden="true" />
                          <span className="hidden sm:inline">Upload</span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              e.target.value = '';
                              handleQuickImageUpload(
                                f,
                                (url) => onUpdatePostImage(post.id, url),
                                post.title
                              );
                            }}
                            className="sr-only"
                            aria-label={`Upload image for ${post.title}`}
                          />
                        </label>
                      )}
                    </div>

                    <div className="text-left">
                      <p className="hidden font-mono text-[9px] font-semibold text-amber-200 sm:block">
                        {postDay} • {formatReadableBlogDate(post.date)}
                      </p>
                      <p className="line-clamp-2 text-[9px] font-extrabold leading-tight text-white sm:text-[11px]">
                        {post.title}
                      </p>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>

          {/* 12 O'Clock Active Dispatch Spotlight + Centered Statement Inside the Radial Arc */}
          <div className="relative z-10 mx-auto mt-3 max-w-2xl text-center">
            {centerDialPost && (
              <button
                type="button"
                onClick={() => handleTouchDialCard(centerDialPost, activeDialIndex)}
                className="mb-4 inline-flex max-w-full flex-wrap items-center justify-center gap-2 rounded-2xl border border-[#dfd0bf] bg-white/95 px-4 py-2 text-left text-xs shadow-sm transition-transform hover:scale-[1.01] cursor-pointer"
              >
                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 font-mono text-[10px] font-extrabold text-amber-900">
                  12 O&apos;CLOCK • {centerDialPost.day || getDayNameFromIsoDate(centerDialPost.date)} ·{' '}
                  {formatReadableBlogDate(centerDialPost.date)}
                </span>
                <span className="line-clamp-1 font-extrabold text-[#251307]">
                  {centerDialPost.title}
                </span>
                <span className="inline-flex items-center gap-1 font-extrabold text-amber-800">
                  <span>Open Content</span>
                  <ArrowRight className="h-3 w-3" aria-hidden="true" />
                </span>
              </button>
            )}

            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#dfd2c3] bg-white/90 px-3.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#5c3c26] shadow-xs">
                <Feather className="h-3 w-3 text-amber-700" aria-hidden="true" />
                {blog.showcaseBadge}
              </span>
            </div>

            <h2 className="mt-4 text-2xl font-extrabold leading-tight tracking-tight text-[#251307] sm:text-4xl text-balance">
              {blog.showcaseTitle}
            </h2>

            <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-[#6b5343]">
              {blog.showcaseSubtitle}
            </p>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              {onOpenEditor && (
                <button
                  type="button"
                  onClick={() => onOpenEditor('posts')}
                  className="inline-flex min-h-11 items-center gap-2.5 rounded-full bg-[#3f210e] py-1.5 pl-5 pr-2 text-xs font-extrabold text-white shadow-md transition-transform hover:scale-[1.03] cursor-pointer sm:text-sm"
                >
                  <span>{blog.showcaseCtaLabel || 'Write or Edit Journal'}</span>
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#fffaf3] text-[#3f210e]">
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </button>
              )}

              {onOpenEditor && (
                <button
                  type="button"
                  onClick={() => onOpenEditor('hero')}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-[#d6c5b3] bg-white px-4 py-2 text-xs font-bold text-[#3f210e] hover:bg-[#f5ece0] cursor-pointer"
                >
                  <ImagePlus className="h-3.5 w-3.5 text-amber-700" aria-hidden="true" />
                  <span>Update Journal Header &amp; Cover</span>
                </button>
              )}

              <button
                type="button"
                onClick={openResearchArticlesView}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-amber-700/35 bg-amber-100/80 px-4 py-2 text-xs font-extrabold text-[#3f210e] hover:bg-amber-200/80 cursor-pointer"
              >
                <FileText className="h-3.5 w-3.5 text-amber-800" aria-hidden="true" />
                <span>Research Article ({allResearchArticles.length})</span>
              </button>
            </div>

            {/* 4 Clean Showcase Stats */}
            <div className="mt-10 grid grid-cols-2 gap-6 border-t border-[#eadfd4] pt-8 sm:grid-cols-4">
              {(blog.showcaseStats || []).map((st) => (
                <div key={st.label}>
                  <p className="text-2xl font-extrabold tracking-tight text-[#251307] sm:text-3xl">
                    {st.value}
                  </p>
                  <p className="mt-1 text-xs font-medium text-[#755b49]">{st.label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* 4. Interactive Archive & Dedicated Research Articles Reader */}
        <div
          id="blog-essays-archive"
          className="border-t border-[#eadfd4] bg-[#f7efe4] px-5 py-12 text-[#251307] sm:px-10"
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="font-mono text-xs font-bold uppercase tracking-widest text-amber-800">
                {selectedCategory === 'Research Article'
                  ? 'Peer-Reviewed Research Archive'
                  : 'Journal Archive & Dispatches'}
              </p>
              <h2 className="mt-1 text-2xl font-extrabold tracking-tight">
                {selectedCategory === 'Research Article'
                  ? `All Published Research Articles (${filteredResearchArticles.length})`
                  : `Published Essays & Notes (${filteredPosts.length})`}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#7c604c]"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={
                    selectedCategory === 'Research Article'
                      ? 'Search articles, Routledge, DOI...'
                      : 'Search essays, date or keyword...'
                  }
                  aria-label="Search blog or research articles"
                  className="min-h-10 rounded-full border border-[#d6c5b3] bg-white pl-9 pr-4 text-xs font-medium text-[#251307] placeholder:text-[#8c705d]"
                />
              </div>

              {onOpenEditor && (
                <button
                  type="button"
                  onClick={() => onOpenEditor('posts')}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-[#3f210e] px-4 py-2 text-xs font-bold text-white shadow cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Add Blog Post</span>
                </button>
              )}
            </div>
          </div>

          {/* Primary Requested Category & Research Article Buttons */}
          <div className="mt-5 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedCategory('Research Article')}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-extrabold transition-colors cursor-pointer ${
                selectedCategory === 'Research Article'
                  ? 'bg-amber-800 text-white shadow-md ring-2 ring-amber-400/50'
                  : 'border border-amber-700/40 bg-amber-100 text-[#3f210e] hover:bg-amber-200'
              }`}
            >
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Research Article ({allResearchArticles.length})</span>
            </button>

            <span aria-hidden="true" className="mx-1 h-5 w-px bg-[#dccbb8]" />

            {categories.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#3f210e] text-white shadow'
                      : 'border border-[#dccbb8] bg-white/80 text-[#5a3c28] hover:bg-white'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          {selectedCategory === 'Research Article' ? (
            <div className="mt-6 space-y-5">
              {/* Sub-filter inside Research Articles */}
              <div className="flex flex-wrap items-center gap-2">
                {[
                  { id: 'All', label: `All Publications (${allResearchArticles.length})` },
                  { id: 'Journals', label: `Journal Articles (${(portfolioData?.journalArticles || []).length})` },
                  { id: 'Chapters', label: `Book Chapters & Proceedings (${(portfolioData?.proceedingsChapters || []).length})` },
                  { id: 'ICSSR', label: `ICSSR & Creative (${(portfolioData?.icssrAndCreative || []).length})` },
                ].map((tabItem) => (
                  <button
                    key={tabItem.id}
                    type="button"
                    onClick={() => setResearchSubFilter(tabItem.id)}
                    className={`rounded-full px-3 py-1 text-[11px] font-bold transition-colors cursor-pointer ${
                      researchSubFilter === tabItem.id
                        ? 'bg-[#2b1407] text-amber-100'
                        : 'border border-[#d8c7b5] bg-white text-[#5a3c28] hover:bg-[#faf4ec]'
                    }`}
                  >
                    {tabItem.label}
                  </button>
                ))}
              </div>

              {/* All Readable Research Articles Cards */}
              <div className="grid gap-5 md:grid-cols-2">
                {filteredResearchArticles.map((art) => (
                  <article
                    key={art.id}
                    className="flex flex-col justify-between rounded-3xl border border-[#e3d4c3] bg-white p-6 shadow-xs transition-shadow hover:shadow-md"
                  >
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="rounded-full bg-amber-100 px-3 py-0.5 text-[11px] font-extrabold text-amber-900">
                          {art.group} • {art.year}
                        </span>
                        <div className="flex flex-wrap gap-1">
                          {(art.tags || []).map((tag) => (
                            <span
                              key={tag}
                              className="rounded-full border border-[#e5d5c5] bg-[#faf4ec] px-2 py-0.5 text-[10px] font-bold text-[#6e503b]"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      </div>

                      <h3 className="text-base font-extrabold leading-snug text-[#251307] sm:text-lg">
                        {art.title}
                      </h3>

                      <p className="text-xs font-semibold text-amber-900">{art.authors}</p>
                      <p className="text-xs italic text-[#7a5f4b]">{art.venue}</p>

                      <p className="rounded-xl border border-[#f0e5d8] bg-[#fcf9f5] p-3 text-xs leading-relaxed text-[#4f3829]">
                        {art.abstract}
                      </p>
                    </div>

                    <footer className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#f0e5d8] pt-4">
                      <button
                        type="button"
                        onClick={() => openArticleReader(art)}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#3f210e] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#572f16] cursor-pointer"
                      >
                        <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Read Research Article</span>
                      </button>

                      {art.doi && (
                        <a
                          href={normalizeExternalUrl(art.doi)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-full border border-[#d6c5b3] bg-[#faf5ee] px-3 py-1.5 font-mono text-[11px] font-bold text-[#3f210e] no-underline hover:bg-[#efe4d6]"
                        >
                          <span>{art.doiLabel || 'Open DOI'}</span>
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>
                      )}
                    </footer>
                  </article>
                ))}
              </div>
            </div>
          ) : (
            <div className="mt-7 grid gap-6 md:grid-cols-2">
            {filteredPosts.map((post) => {
              const postDay = post.day || getDayNameFromIsoDate(post.date);
              return (
                <article
                  key={post.id}
                  className="group flex flex-col overflow-hidden rounded-3xl border border-[#e3d4c3] bg-white shadow-sm transition-shadow hover:shadow-lg"
                >
                  <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#3a1e0c]">
                    <img
                      src={post.coverImage || './blog-arc-1.jpg'}
                      alt={post.title}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <span className="absolute left-3.5 top-3.5 rounded-full bg-[#2b1407]/85 px-3 py-1 text-[11px] font-bold text-[#fff5ea] backdrop-blur-xs">
                      {post.category}
                    </span>

                    {onUpdatePostImage && (
                      <label
                        className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1 text-[11px] font-extrabold text-[#2b1407] shadow-md hover:bg-white cursor-pointer"
                        title="Upload cover image for this essay"
                      >
                        <Camera className="h-3.5 w-3.5 text-amber-700" aria-hidden="true" />
                        <span>Upload Image</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            e.target.value = '';
                            handleQuickImageUpload(
                              f,
                              (url) => onUpdatePostImage(post.id, url),
                              'Post Cover Image'
                            );
                          }}
                          className="sr-only"
                          aria-label={`Upload cover image for ${post.title}`}
                        />
                      </label>
                    )}
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-6">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-[#7a5f4b]">
                        <span className="inline-flex items-center gap-1 font-bold text-amber-900">
                          <Calendar className="h-3 w-3" aria-hidden="true" />
                          {postDay}, {formatReadableBlogDate(post.date)}
                        </span>
                        <span aria-hidden="true">•</span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" aria-hidden="true" />
                          {post.readTime}
                        </span>
                      </div>

                      <h3 className="mt-2 text-lg font-extrabold leading-snug text-[#251307]">
                        {post.title}
                      </h3>

                      <p className="mt-2 text-sm leading-relaxed text-[#5c4434]">
                        {post.excerpt}
                      </p>
                    </div>

                    <footer className="mt-5 space-y-3 border-t border-[#f0e5d8] pt-4">
                      {(post.youtubeUrl || post.instagramUrl || post.websiteUrl) && (
                        <div className="flex flex-wrap gap-2">
                          {post.youtubeUrl && (
                            <a
                              href={normalizeExternalUrl(post.youtubeUrl)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3 py-1 text-[11px] font-bold text-rose-800 border border-rose-200 no-underline hover:bg-rose-100"
                            >
                              <YouTubeIcon className="h-3.5 w-3.5 text-rose-600" aria-hidden="true" />
                              <span>{post.youtubeLabel || 'YouTube Video'}</span>
                            </a>
                          )}
                          {post.instagramUrl && (
                            <a
                              href={normalizeExternalUrl(post.instagramUrl)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 rounded-full bg-pink-50 px-3 py-1 text-[11px] font-bold text-pink-800 border border-pink-200 no-underline hover:bg-pink-100"
                            >
                              <InstagramIcon className="h-3.5 w-3.5 text-pink-600" aria-hidden="true" />
                              <span>{post.instagramLabel || 'Instagram'}</span>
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
                                  onOpenLms();
                                }
                              }}
                              target={post.websiteUrl.startsWith('#') ? undefined : '_blank'}
                              rel={post.websiteUrl.startsWith('#') ? undefined : 'noopener noreferrer'}
                              className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-[11px] font-bold text-amber-900 border border-amber-200 no-underline hover:bg-amber-100"
                            >
                              <Globe className="h-3.5 w-3.5 text-amber-700" aria-hidden="true" />
                              <span>{post.websiteLabel || 'Website Link'}</span>
                            </a>
                          )}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            if (soundEnabled) playGearOpenChime();
                            setActivePost(post);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#3f210e] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#572f16] cursor-pointer"
                        >
                          <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Read Full Essay</span>
                        </button>

                        {onOpenEditor && (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onOpenEditor('posts', post.id)}
                              className="inline-flex items-center gap-1 rounded-full border border-[#d6c5b3] bg-[#faf5ee] px-3 py-1.5 text-xs font-bold text-[#3f210e] hover:bg-[#efe4d6] cursor-pointer"
                            >
                              <Edit3 className="h-3 w-3" aria-hidden="true" />
                              <span>Edit</span>
                            </button>
                            {onDeletePost && (
                              <button
                                type="button"
                                onClick={() => onDeletePost(post.id)}
                                aria-label={`Delete ${post.title}`}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </footer>
                  </div>
                </article>
              );
            })}
            </div>
          )}
        </div>

        {/* 5. YouTube, Instagram & Other Website Social Media Live Links Footer Bar */}
        <div
          id="blog-social-hub"
          className="border-t border-[#eadfd4] bg-[#fffaf3] px-5 py-10 text-[#251307] sm:px-10"
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="font-mono text-xs font-bold uppercase tracking-widest text-amber-800">
                Social Media &amp; External Websites
              </p>
              <h2 className="mt-1 text-xl font-extrabold">
                Connect on YouTube, Instagram &amp; Scholarly Websites
              </h2>
            </div>

            {onOpenEditor && (
              <button
                type="button"
                onClick={() => onOpenEditor('social')}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-[#3f210e] px-4 py-2 text-xs font-extrabold text-white shadow cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Edit / Add YouTube, Insta &amp; Websites</span>
              </button>
            )}
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {socialChannels.map((ch) => (
              <a
                key={ch.id || `${ch.platform}-${ch.url}`}
                href={normalizeExternalUrl(ch.url)}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between gap-3 rounded-2xl border border-[#e3d4c3] bg-white p-4 no-underline shadow-xs transition-transform hover:-translate-y-0.5 hover:shadow-md"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#fbf5ec] border border-[#e8d9c8]">
                    <SocialBadgeIcon platform={ch.platform} />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-extrabold text-[#251307]">{ch.label}</p>
                    <p className="truncate font-mono text-[11px] text-[#755b49]">
                      {ch.handle || ch.platform}
                    </p>
                  </div>
                </div>
                <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[#8a6c56]" aria-hidden="true" />
              </a>
            ))}
          </div>
        </div>
      </div>

      {/* Full Essay Reader <dialog> (Date, Day, Title, Full Content, Gear Prev/Next, Media Links & Edit) */}
      <dialog
        ref={readerDialogRef}
        aria-labelledby="blog-reader-title"
        onCancel={(e) => {
          e.preventDefault();
          setActivePost(null);
        }}
        className="clay-dialog max-w-3xl!"
      >
        {activePost && (
          <div className="bg-[#fffcf7] text-[#251307]">
            <div className="relative aspect-[16/8] w-full overflow-hidden bg-[#3a1e0c]">
              <img
                src={activePost.coverImage || './blog-arc-1.jpg'}
                alt={activePost.title}
                className="h-full w-full object-cover"
              />
              <button
                type="button"
                onClick={() => setActivePost(null)}
                aria-label="Close essay reader"
                className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/95 text-[#251307] shadow-md hover:bg-white cursor-pointer"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
              <span className="absolute bottom-4 left-6 inline-flex items-center gap-2 rounded-full bg-[#2a1408]/90 px-3.5 py-1 text-xs font-bold text-amber-100">
                <span>{activePost.category}</span>
                <span aria-hidden="true">•</span>
                <span>
                  {activePost.day || getDayNameFromIsoDate(activePost.date)},{' '}
                  {formatReadableBlogDate(activePost.date)}
                </span>
                <span aria-hidden="true">•</span>
                <span>{activePost.readTime}</span>
              </span>
            </div>

            <div className="space-y-5 p-6 sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <h2 id="blog-reader-title" className="text-2xl font-extrabold leading-tight sm:text-3xl">
                  {activePost.title}
                </h2>
                {onOpenEditor && (
                  <button
                    type="button"
                    onClick={() => {
                      const id = activePost.id;
                      setActivePost(null);
                      onOpenEditor('posts', id);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#d6c5b3] bg-white px-3.5 py-1.5 text-xs font-bold text-[#3f210e] hover:bg-[#f5ece0] cursor-pointer"
                  >
                    <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Edit / Modify Content</span>
                  </button>
                )}
              </div>

              <div className="space-y-4 text-sm leading-relaxed text-[#463123] sm:text-base">
                {String(activePost.body || activePost.excerpt)
                  .split(/\n\s*\n/)
                  .map((para, idx) => (
                    <p key={idx}>{para}</p>
                  ))}
              </div>

              {activeEmbedUrl && (
                <div className="overflow-hidden rounded-2xl border border-[#e3d4c3] bg-black">
                  <div className="aspect-video w-full">
                    <iframe
                      src={activeEmbedUrl}
                      title={`${activePost.title} YouTube video`}
                      className="h-full w-full"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  </div>
                </div>
              )}

              {(activePost.youtubeUrl || activePost.instagramUrl || activePost.websiteUrl) && (
                <div className="rounded-2xl border border-[#e6d7c7] bg-[#f7efe4] p-4">
                  <p className="mb-2.5 text-xs font-extrabold uppercase tracking-wider text-amber-900">
                    Connected Videos, Social Posts &amp; External Websites
                  </p>
                  <div className="flex flex-wrap gap-2.5">
                    {activePost.youtubeUrl && (
                      <a
                        href={normalizeExternalUrl(activePost.youtubeUrl)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 rounded-full bg-rose-600 px-4 py-2 text-xs font-bold text-white no-underline hover:bg-rose-700"
                      >
                        <YouTubeIcon className="h-4 w-4" aria-hidden="true" />
                        <span>{activePost.youtubeLabel || 'Watch on YouTube'}</span>
                      </a>
                    )}
                    {activePost.instagramUrl && (
                      <a
                        href={normalizeExternalUrl(activePost.instagramUrl)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-amber-500 via-pink-600 to-purple-600 px-4 py-2 text-xs font-bold text-white no-underline"
                      >
                        <InstagramIcon className="h-4 w-4" aria-hidden="true" />
                        <span>{activePost.instagramLabel || 'View on Instagram'}</span>
                      </a>
                    )}
                    {activePost.websiteUrl && (
                      <a
                        href={
                          activePost.websiteUrl.startsWith('#')
                            ? activePost.websiteUrl
                            : normalizeExternalUrl(activePost.websiteUrl)
                        }
                        onClick={(e) => {
                          if (activePost.websiteUrl === '#lms' && onOpenLms) {
                            e.preventDefault();
                            setActivePost(null);
                            onOpenLms();
                          }
                        }}
                        target={activePost.websiteUrl.startsWith('#') ? undefined : '_blank'}
                        rel={activePost.websiteUrl.startsWith('#') ? undefined : 'noopener noreferrer'}
                        className="inline-flex items-center gap-2 rounded-full bg-[#3f210e] px-4 py-2 text-xs font-bold text-white no-underline hover:bg-[#592f14]"
                      >
                        <Globe className="h-4 w-4" aria-hidden="true" />
                        <span>{activePost.websiteLabel || 'Open External Website'}</span>
                      </a>
                    )}
                  </div>
                </div>
              )}

              {/* Clockwise / Counter-Clockwise Navigation inside Reader */}
              {dialPosts.length > 1 && (
                <div className="flex items-center justify-between border-t border-[#eadfd4] pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      const curr = dialPosts.findIndex((p) => p.id === activePost.id);
                      const nextIdx = (curr - 1 + dialPosts.length) % dialPosts.length;
                      setActiveDialIndex(nextIdx);
                      if (soundEnabled) playGearTickSound(nextIdx);
                      setActivePost(dialPosts[nextIdx]);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#d6c5b3] bg-white px-4 py-2 text-xs font-bold text-[#3f210e] hover:bg-[#f5ece0] cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Previous Dial Essay</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const curr = dialPosts.findIndex((p) => p.id === activePost.id);
                      const nextIdx = (curr + 1) % dialPosts.length;
                      setActiveDialIndex(nextIdx);
                      if (soundEnabled) playGearTickSound(nextIdx);
                      setActivePost(dialPosts[nextIdx]);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#3f210e] px-4 py-2 text-xs font-bold text-white hover:bg-[#592f14] cursor-pointer"
                  >
                    <span>Next Dial Essay</span>
                    <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </dialog>
      {/* Research Article Full-Text Reader & Inline Content Editor <dialog> */}
      <dialog
        ref={articleDialogRef}
        aria-labelledby="research-article-dialog-title"
        onCancel={(e) => {
          e.preventDefault();
          setActiveResearchArticle(null);
        }}
        className="clay-dialog max-w-3xl!"
      >
        {activeResearchArticle && (
          <div className="bg-[#fffcf7] p-6 text-[#251307] sm:p-8 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#eadfd4] pb-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-amber-100 px-3 py-0.5 text-xs font-extrabold text-amber-900">
                    {activeResearchArticle.group} • {activeResearchArticle.year}
                  </span>
                  {(activeResearchArticle.tags || []).map((t) => (
                    <span
                      key={t}
                      className="rounded-full border border-[#e3d4c3] bg-[#faf4ec] px-2.5 py-0.5 text-[11px] font-bold text-[#6e503b]"
                    >
                      {t}
                    </span>
                  ))}
                </div>
                <h2 id="research-article-dialog-title" className="text-xl font-extrabold leading-snug sm:text-2xl">
                  {activeResearchArticle.title}
                </h2>
                <p className="text-xs font-bold text-amber-900">{activeResearchArticle.authors}</p>
                <p className="text-xs italic text-[#755b49]">{activeResearchArticle.venue}</p>
              </div>

              <button
                type="button"
                onClick={() => setActiveResearchArticle(null)}
                aria-label="Close research article reader"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#d6c5b3] bg-white text-[#251307] hover:bg-[#f5ece0] cursor-pointer"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {editingArticleMode && onOpenEditor ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (onUpdateArticleCustomBody) {
                    onUpdateArticleCustomBody(activeResearchArticle.id, {
                      abstract: articleDraft.abstract,
                      fullText: articleDraft.fullText,
                    });
                  }
                  setActiveResearchArticle((prev) =>
                    prev
                      ? { ...prev, abstract: articleDraft.abstract, fullText: articleDraft.fullText }
                      : null
                  );
                  setEditingArticleMode(false);
                  showTempNotice('Research article content saved!');
                }}
                className="space-y-3"
              >
                <div>
                  <label className="mb-1 block text-xs font-extrabold uppercase text-[#5a3b26]">
                    Article Summary / Abstract
                  </label>
                  <textarea
                    rows={2}
                    value={articleDraft.abstract}
                    onChange={(e) => setArticleDraft((d) => ({ ...d, abstract: e.target.value }))}
                    className="clay-input text-xs!"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-extrabold uppercase text-[#5a3b26]">
                    Full Article Content / Paper Text
                  </label>
                  <textarea
                    rows={8}
                    value={articleDraft.fullText}
                    onChange={(e) => setArticleDraft((d) => ({ ...d, fullText: e.target.value }))}
                    className="clay-input text-xs!"
                  />
                </div>
                <div className="flex flex-wrap justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingArticleMode(false)}
                    className="rounded-full border border-[#d6c5b3] bg-white px-4 py-2 text-xs font-bold text-[#3f210e] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#3f210e] px-5 py-2 text-xs font-extrabold text-white cursor-pointer"
                  >
                    <Save className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Save Article Text</span>
                  </button>
                </div>
              </form>
            ) : (
              <>
                <div className="space-y-3 text-sm leading-relaxed text-[#422e20] sm:text-base">
                  {String(activeResearchArticle.fullText || activeResearchArticle.abstract)
                    .split(/\n\s*\n/)
                    .map((block, i) => (
                      <p key={i} className="whitespace-pre-line">
                        {block}
                      </p>
                    ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#eadfd4] pt-4">
                  {onOpenEditor && (
                    <button
                      type="button"
                      onClick={() => setEditingArticleMode(true)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#d6c5b3] bg-white px-4 py-2 text-xs font-bold text-[#3f210e] hover:bg-[#f5ece0] cursor-pointer"
                    >
                      <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Edit / Paste Full Article Content</span>
                    </button>
                  )}

                  {activeResearchArticle.doi && (
                    <a
                      href={normalizeExternalUrl(activeResearchArticle.doi)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#3f210e] px-4 py-2 text-xs font-extrabold text-white no-underline hover:bg-[#592f14]"
                    >
                      <span>Open DOI ({activeResearchArticle.doiLabel || 'Publisher Link'})</span>
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </>
            )}
          </div>
        )}
      </dialog>
    </section>
  );
}
