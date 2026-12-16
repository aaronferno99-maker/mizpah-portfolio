import { useEffect, useRef, useState } from 'react';
import {
  Bold,
  Camera,
  Download,
  Edit3,
  Eye,
  EyeOff,
  FileText,
  Globe,
  Heading2,
  ImagePlus,
  Italic,
  List,
  ListOrdered,
  Plus,
  Quote,
  RotateCcw,
  Save,
  Trash2,
  Type,
  Upload,
  X,
} from 'lucide-react';
import { InstagramIcon, YouTubeIcon } from './SocialBrandIcons';
import BlogArticleReaderBody from './BlogArticleReaderBody';
import {
  BLOG_CATEGORY_BUTTONS,
  BLOG_READING_STYLES,
  INITIAL_BLOG_DATA,
  formatReadableBlogDate,
  getDayNameFromIsoDate,
} from '../data/blogData';
import { compressAndReadImageFile, normalizeExternalUrl } from '../utils/imageUpload';
import { downloadWordStyleTemplate, parseBlogWordFile } from '../utils/wordBlogFormat';

function getTodayIsoAndDay() {
  const iso = new Date().toISOString().slice(0, 10);
  return { iso, day: getDayNameFromIsoDate(iso) };
}

const BLOG_FONT_OPTIONS = [
  { id: 'sans', label: 'Sans Editorial (Plus Jakarta)' },
  { id: 'serif', label: 'Literary Serif (Newsreader)' },
  { id: 'mono', label: 'Typewriter (JetBrains Mono)' },
  { id: 'tamil-sans', label: 'தமிழ் Sans (Noto Sans Tamil)' },
  { id: 'tamil-serif', label: 'தமிழ் Serif (Noto Serif Tamil)' },
];

const BLOG_SIZE_OPTIONS = [
  { id: 'normal', label: 'Normal' },
  { id: 'comfortable', label: 'Comfortable' },
  { id: 'large', label: 'Editorial XL' },
];

const TAMIL_QUICK_CHARS = [
  'அ', 'ஆ', 'இ', 'ஈ', 'உ', 'ஊ', 'எ', 'ஏ', 'ஐ', 'ஒ', 'ஓ', 'ஔ', 'ஃ',
  'க', 'ச', 'ட', 'த', 'ப', 'ம', 'ந', 'வ', 'ர', 'ல', 'ழ', 'ள', 'ற', 'ன',
];

function getEditorFontCss(fontKey = 'sans') {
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

function getEmptyPost() {
  const { iso, day } = getTodayIsoAndDay();
  return {
    title: '',
    category: 'Research',
    date: iso,
    day,
    readTime: '5 min read',
    readingStyle: 'newspaper',
    fontFamily: 'sans',
    fontSize: 'comfortable',
    coverImage: './blog-arc-1.jpg',
    excerpt: '',
    body: '',
    youtubeUrl: '',
    youtubeLabel: '',
    instagramUrl: '',
    instagramLabel: '',
    websiteUrl: '',
    websiteLabel: '',
    newspaperKicker: '',
    newspaperNote: '',
    magazinePhoto1: '',
    magazinePhoto2: '',
    magazinePhoto3: '',
    magazineQuote: '',
    magazineCalloutTitle: '',
    magazineCalloutText: '',
    researchHeaderTag: '',
    researchAbstract: '',
    poetryKicker: '',
    poetryNote: '',
    movieNote: '',
    featured: true,
  };
}

const EMPTY_SOCIAL = {
  platform: 'YouTube',
  label: '',
  handle: '',
  url: 'https://',
};

export default function BlogEditorModal({
  open,
  initialTab = 'posts',
  initialPostId = null,
  blogData,
  heroImage,
  onUpdateBlogData,
  onResetBlogData,
  onUpdateHeroImage,
  onSyncSocialProfileTile,
  onClose,
}) {
  const dialogRef = useRef(null);
  const contentTextareaRef = useRef(null);
  const blog = blogData || INITIAL_BLOG_DATA;
  const [showTamilBar, setShowTamilBar] = useState(false);
  const [showLivePreview, setShowLivePreview] = useState(true);

  const [tab, setTab] = useState(initialTab);
  const [editingPostId, setEditingPostId] = useState(initialPostId);
  const [postForm, setPostForm] = useState(getEmptyPost);

  const [heroForm, setHeroForm] = useState({
    promoBanner: blog.promoBanner || '',
    badgeText: blog.badgeText || '',
    heroTitle: blog.heroTitle || '',
    heroSubtitle: blog.heroSubtitle || '',
    heroImage: blog.heroImage || './blog-hero.jpg',
    moodPrompt: blog.moodPrompt || '',
    moodQuote: blog.moodQuote || '',
    showcaseTitle: blog.showcaseTitle || '',
    showcaseSubtitle: blog.showcaseSubtitle || '',
    showcaseCtaLabel: blog.showcaseCtaLabel || '',
  });

  const [socialForm, setSocialForm] = useState(EMPTY_SOCIAL);
  const [editingSocialIndex, setEditingSocialIndex] = useState(null);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    setTab(initialTab || 'posts');
    setNotice('');
    if (initialPostId) {
      const found = (blog.posts || []).find((p) => p.id === initialPostId);
      if (found) {
        setEditingPostId(found.id);
        setPostForm({ ...getEmptyPost(), ...found });
      }
    } else {
      setEditingPostId(null);
      setPostForm(getEmptyPost());
    }
  }, [open, initialTab, initialPostId]);

  useEffect(() => {
    setHeroForm({
      promoBanner: blog.promoBanner || '',
      badgeText: blog.badgeText || '',
      heroTitle: blog.heroTitle || '',
      heroSubtitle: blog.heroSubtitle || '',
      heroImage: blog.heroImage || './blog-hero.jpg',
      moodPrompt: blog.moodPrompt || '',
      moodQuote: blog.moodQuote || '',
      showcaseTitle: blog.showcaseTitle || '',
      showcaseSubtitle: blog.showcaseSubtitle || '',
      showcaseCtaLabel: blog.showcaseCtaLabel || '',
    });
  }, [blog]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);

  const flashNotice = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 3200);
  };

  const handleUploadImage = async (file, onSuccess) => {
    if (!file) return;
    try {
      const dataUrl = await compressAndReadImageFile(file, 1200, 0.85);
      onSuccess(dataUrl);
      flashNotice('Image uploaded and saved!');
    } catch (err) {
      flashNotice(err?.message || 'Image upload failed.');
    }
  };

  const handleSavePost = (e) => {
    e.preventDefault();
    const { iso, day: defaultDay } = getTodayIsoAndDay();
    const resolvedDate = postForm.date.trim() || iso;
    const resolvedDay = postForm.day.trim() || getDayNameFromIsoDate(resolvedDate) || defaultDay;

    const built = {
      id:
        editingPostId ||
        `post-${postForm.title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .slice(0, 60)
          .replace(/^-|-$/g, '')}-${Date.now().toString(36)}`,
      title: postForm.title.trim(),
      category: postForm.category.trim() || 'Literary Notes',
      date: resolvedDate,
      day: resolvedDay,
      readTime: postForm.readTime.trim() || '5 min read',
      readingStyle: postForm.readingStyle || 'newspaper',
      fontFamily: postForm.fontFamily || 'sans',
      fontSize: postForm.fontSize || 'comfortable',
      coverImage: postForm.coverImage.trim() || './blog-arc-1.jpg',
      excerpt: postForm.excerpt.trim(),
      body: postForm.body.trim() || postForm.excerpt.trim(),
      youtubeUrl: postForm.youtubeUrl.trim(),
      youtubeLabel: postForm.youtubeLabel.trim(),
      instagramUrl: postForm.instagramUrl.trim(),
      instagramLabel: postForm.instagramLabel.trim(),
      websiteUrl: postForm.websiteUrl.trim(),
      websiteLabel: postForm.websiteLabel.trim(),
      newspaperKicker: (postForm.newspaperKicker || '').trim(),
      newspaperNote: (postForm.newspaperNote || '').trim(),
      magazinePhoto1: (postForm.magazinePhoto1 || '').trim(),
      magazinePhoto2: (postForm.magazinePhoto2 || '').trim(),
      magazinePhoto3: (postForm.magazinePhoto3 || '').trim(),
      magazineQuote: (postForm.magazineQuote || '').trim(),
      magazineCalloutTitle: (postForm.magazineCalloutTitle || '').trim(),
      magazineCalloutText: (postForm.magazineCalloutText || '').trim(),
      researchHeaderTag: (postForm.researchHeaderTag || '').trim(),
      researchAbstract: (postForm.researchAbstract || '').trim(),
      poetryKicker: (postForm.poetryKicker || '').trim(),
      poetryNote: (postForm.poetryNote || '').trim(),
      movieNote: (postForm.movieNote || '').trim(),
      featured: Boolean(postForm.featured),
    };

    onUpdateBlogData((prev) => {
      const current = prev.posts || [];
      const nextPosts = editingPostId
        ? current.map((p) => (p.id === editingPostId ? built : p))
        : [built, ...current];
      return { ...prev, posts: nextPosts };
    });

    flashNotice(editingPostId ? 'Essay updated!' : 'Published new blog post!');
    setEditingPostId(null);
    setPostForm(getEmptyPost());
  };

  const handleDeletePost = (postId) => {
    onUpdateBlogData((prev) => ({
      ...prev,
      posts: (prev.posts || []).filter((p) => p.id !== postId),
    }));
    if (editingPostId === postId) {
      setEditingPostId(null);
      setPostForm(getEmptyPost());
    }
    flashNotice('Removed blog post.');
  };

  const handleSaveHeroConfig = (e) => {
    e.preventDefault();
    onUpdateBlogData((prev) => ({
      ...prev,
      ...heroForm,
    }));
    flashNotice('Updated Blog Hero & Editorial Showcase!');
  };

  const handleUpdateArcCard = (arcId, field, value) => {
    onUpdateBlogData((prev) => ({
      ...prev,
      arcGallery: (prev.arcGallery || []).map((c) =>
        c.id === arcId ? { ...c, [field]: value } : c
      ),
    }));
  };

  const handleSaveSocialChannel = (e) => {
    e.preventDefault();
    const cleanUrl = normalizeExternalUrl(socialForm.url);
    if (!cleanUrl || !socialForm.label.trim()) return;
    const built = {
      id:
        editingSocialIndex !== null && blog.socialChannels?.[editingSocialIndex]?.id
          ? blog.socialChannels[editingSocialIndex].id
          : `soc-${Date.now()}`,
      platform: socialForm.platform.trim() || 'Website',
      label: socialForm.label.trim(),
      handle: socialForm.handle.trim() || socialForm.platform.trim(),
      url: cleanUrl,
    };

    onUpdateBlogData((prev) => {
      const list = prev.socialChannels || [];
      const nextList =
        editingSocialIndex !== null
          ? list.map((it, idx) => (idx === editingSocialIndex ? built : it))
          : [...list, built];
      return { ...prev, socialChannels: nextList };
    });

    // Optional convenience: also mirror into Hero's social icons when adding a new channel
    if (onSyncSocialProfileTile && editingSocialIndex === null) {
      onSyncSocialProfileTile({
        label: built.platform === 'Website' ? built.label : built.platform,
        handle: built.handle,
        url: built.url,
      });
    }

    flashNotice(
      editingSocialIndex !== null
        ? 'Updated social / website link!'
        : 'Added social media / website link!'
    );
    setEditingSocialIndex(null);
    setSocialForm(EMPTY_SOCIAL);
  };

  const handleDeleteSocial = (idx) => {
    onUpdateBlogData((prev) => ({
      ...prev,
      socialChannels: (prev.socialChannels || []).filter((_, i) => i !== idx),
    }));
    if (editingSocialIndex === idx) {
      setEditingSocialIndex(null);
      setSocialForm(EMPTY_SOCIAL);
    }
    flashNotice('Removed social channel.');
  };

  const tabs = [
    { id: 'posts', label: 'Essays & Post Photos' },
    { id: 'hero', label: 'Blog Hero & Arc Gallery' },
    { id: 'social', label: 'YouTube, Insta & Websites' },
    { id: 'portrait', label: 'Landing Page Image' },
  ];

  const insertIntoBody = (before, after = '', placeholder = '') => {
    const el = contentTextareaRef.current;
    const currentText = postForm.body || '';
    if (!el) {
      setPostForm((f) => ({ ...f, body: `${currentText}${before}${placeholder}${after}` }));
      return;
    }
    const start = el.selectionStart ?? currentText.length;
    const end = el.selectionEnd ?? currentText.length;
    const selected = currentText.slice(start, end) || placeholder;
    const nextBody =
      currentText.slice(0, start) + before + selected + after + currentText.slice(end);
    setPostForm((f) => ({ ...f, body: nextBody }));
    requestAnimationFrame(() => {
      el.focus();
      const cursorPos = start + before.length + selected.length + after.length;
      el.setSelectionRange(cursorPos, cursorPos);
    });
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="blog-studio-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className="fixed inset-0 m-0 h-dvh w-screen max-w-none max-h-none overflow-y-auto border-0 bg-[#fbf7f0] p-0 text-[#1d0f07]"
    >
      <div className="min-h-full w-full bg-[#fbf7f0] px-5 py-6 text-[#1d0f07] sm:px-10 lg:px-14">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="font-mono text-xs font-extrabold uppercase tracking-wider text-amber-800">
              Blog, Image Upload &amp; Social Media Studio
            </p>
            <h2 id="blog-studio-title" className="mt-1 text-2xl font-extrabold">
              Edit Blog, Upload Photos &amp; Manage Links
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              aria-label="Close blog studio"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-[#d6c5b3] bg-white text-[#251307] hover:bg-[#f5ece0] cursor-pointer"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Studio Tabs */}
        <div className="mt-5 flex flex-wrap gap-2">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`rounded-full px-4 py-2 text-xs font-extrabold transition-colors cursor-pointer ${
                tab === t.id
                  ? 'bg-[#3f210e] text-white shadow'
                  : 'border border-[#d6c5b3] bg-white text-[#5a3c28] hover:bg-[#f3e8da]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {notice && (
          <p
            role="status"
            className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-900"
          >
            {notice}
          </p>
        )}

        {/* TAB 1: Blog Posts & Cover Photo Upload */}
        {tab === 'posts' && (
          <div className="mt-5 grid gap-5 lg:grid-cols-12">
            <form
              onSubmit={handleSavePost}
              className="space-y-3 rounded-2xl border border-[#e3d4c3] bg-white p-5 shadow-xs lg:col-span-7"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-extrabold">
                  {editingPostId ? 'Editing Blog Essay' : 'Publish New Essay'}
                </h3>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowLivePreview((p) => !p)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-extrabold cursor-pointer ${
                      showLivePreview
                        ? 'border-[#be123c] bg-[#be123c] text-white'
                        : 'border-[#d6c5b3] bg-white text-[#3f210e] hover:bg-amber-50'
                    }`}
                  >
                    {showLivePreview ? (
                      <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>{showLivePreview ? 'Hide Live Preview' : 'Show Live Preview'}</span>
                  </button>
                  {editingPostId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingPostId(null);
                        setPostForm(getEmptyPost());
                      }}
                      className="text-xs font-bold text-amber-800 underline cursor-pointer"
                    >
                      + Switch to New Essay
                    </button>
                  )}
                </div>
              </div>

              {/* Structured Blog Format: Date + Day + Category + Read Time */}
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                <div>
                  <label htmlFor="blog-date-input" className="mb-1 block text-[10px] font-extrabold uppercase text-[#5a3b26]">
                    Date *
                  </label>
                  <input
                    id="blog-date-input"
                    type="date"
                    required
                    value={/^\d{4}-\d{2}-\d{2}$/.test(postForm.date) ? postForm.date : getTodayIsoAndDay().iso}
                    onChange={(e) => {
                      const nextDate = e.target.value;
                      setPostForm((f) => ({
                        ...f,
                        date: nextDate,
                        day: getDayNameFromIsoDate(nextDate),
                      }));
                    }}
                    className="clay-input min-h-10! py-1.5! text-xs!"
                  />
                </div>
                <div>
                  <label htmlFor="blog-day-input" className="mb-1 block text-[10px] font-extrabold uppercase text-[#5a3b26]">
                    Day *
                  </label>
                  <select
                    id="blog-day-input"
                    value={postForm.day || 'Saturday'}
                    onChange={(e) => setPostForm((f) => ({ ...f, day: e.target.value }))}
                    className="clay-input min-h-10! py-1.5! text-xs!"
                  >
                    {['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="blog-category-input" className="mb-1 block text-[10px] font-extrabold uppercase text-[#5a3b26]">
                    Category
                  </label>
                  <select
                    id="blog-category-input"
                    value={BLOG_CATEGORY_BUTTONS.includes(postForm.category) ? postForm.category : 'Research'}
                    onChange={(e) => setPostForm((f) => ({ ...f, category: e.target.value }))}
                    className="clay-input min-h-10! py-1.5! text-xs!"
                  >
                    {BLOG_CATEGORY_BUTTONS.map((catName) => (
                      <option key={catName} value={catName}>
                        {catName}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="blog-readtime-input" className="mb-1 block text-[10px] font-extrabold uppercase text-[#5a3b26]">
                    Read Time
                  </label>
                  <input
                    id="blog-readtime-input"
                    type="text"
                    value={postForm.readTime}
                    onChange={(e) => setPostForm((f) => ({ ...f, readTime: e.target.value }))}
                    placeholder="5 min read"
                    className="clay-input min-h-10! py-1.5! text-xs!"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="blog-title-input" className="mb-1 block text-[10px] font-extrabold uppercase text-[#5a3b26]">
                  Title *
                </label>
                <input
                  id="blog-title-input"
                  type="text"
                  required
                  value={postForm.title}
                  onChange={(e) => setPostForm((f) => ({ ...f, title: e.target.value }))}
                  placeholder="Blog Essay / Entry Title *"
                  className="clay-input min-h-10! py-1.5! text-xs!"
                />
              </div>

              {/* Cover Photo Upload + URL */}
              <div className="rounded-xl border border-[#e5d5c5] bg-[#faf4ec] p-3 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-[#3f210e]">
                    Essay Cover Photo
                  </span>
                  <label className="inline-flex items-center gap-1.5 rounded-full bg-[#3f210e] px-3 py-1.5 text-[11px] font-bold text-white cursor-pointer">
                    <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Upload Image from Device</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        e.target.value = '';
                        handleUploadImage(f, (url) =>
                          setPostForm((prev) => ({ ...prev, coverImage: url }))
                        );
                      }}
                      className="sr-only"
                    />
                  </label>
                </div>
                <div className="flex items-center gap-3">
                  <img
                    src={postForm.coverImage || './blog-arc-1.jpg'}
                    alt="Cover preview"
                    className="h-14 w-20 rounded-lg border border-[#d6c5b3] object-cover shrink-0"
                  />
                  <input
                    type="text"
                    value={postForm.coverImage}
                    onChange={(e) => setPostForm((f) => ({ ...f, coverImage: e.target.value }))}
                    placeholder="Or paste Image URL (/blog-arc-1.jpg or https://...)"
                    className="clay-input min-h-10! py-1.5! text-xs!"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="blog-excerpt-input" className="mb-1 block text-[10px] font-extrabold uppercase text-[#5a3b26]">
                  Summary Excerpt *
                </label>
                <textarea
                  id="blog-excerpt-input"
                  rows={2}
                  required
                  value={postForm.excerpt}
                  onChange={(e) => setPostForm((f) => ({ ...f, excerpt: e.target.value }))}
                  placeholder="Short summary shown on the preview card *"
                  className="clay-input text-xs!"
                />
              </div>

              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label htmlFor="blog-content-input" className="block text-xs font-extrabold uppercase tracking-wider text-[#3f210e]">
                    Content * (Supports Styles, Bullets, Headings &amp; Tamil Fonts)
                  </label>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <select
                      aria-label="Article reading style"
                      value={postForm.readingStyle || 'newspaper'}
                      onChange={(e) => setPostForm((f) => ({ ...f, readingStyle: e.target.value }))}
                      className="rounded-lg border border-[#d6c5b3] bg-amber-50 px-2.5 py-1 text-xs font-extrabold text-[#3f210e]"
                    >
                      {BLOG_READING_STYLES.map((st) => (
                        <option key={st.id} value={st.id}>
                          Style: {st.label}
                        </option>
                      ))}
                    </select>
                    <select
                      aria-label="Writing font family"
                      value={postForm.fontFamily || 'sans'}
                      onChange={(e) => {
                        const val = e.target.value;
                        setPostForm((f) => ({ ...f, fontFamily: val }));
                        if (val.startsWith('tamil')) setShowTamilBar(true);
                      }}
                      className="rounded-lg border border-[#d6c5b3] bg-white px-2.5 py-1 text-xs font-bold text-[#251307]"
                    >
                      {BLOG_FONT_OPTIONS.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                    <select
                      aria-label="Writing font size"
                      value={postForm.fontSize || 'comfortable'}
                      onChange={(e) => setPostForm((f) => ({ ...f, fontSize: e.target.value }))}
                      className="rounded-lg border border-[#d6c5b3] bg-white px-2 py-1 text-xs font-bold text-[#251307]"
                    >
                      {BLOG_SIZE_OPTIONS.map((sz) => (
                        <option key={sz.id} value={sz.id}>
                          {sz.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Writing Styles, Bullets & Tamil Toolbar */}
                <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-[#e3d4c3] bg-[#faf4ec] p-2">
                  <button
                    type="button"
                    onClick={() => insertIntoBody('**', '**', 'bold text')}
                    title="Bold"
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#d6c5b3] bg-white px-2.5 text-xs font-extrabold text-[#251307] hover:bg-amber-50 cursor-pointer"
                  >
                    <Bold className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Bold</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => insertIntoBody('*', '*', 'italic text')}
                    title="Italic"
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#d6c5b3] bg-white px-2.5 text-xs font-bold text-[#251307] hover:bg-amber-50 cursor-pointer"
                  >
                    <Italic className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Italic</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => insertIntoBody('\n\n## ', '\n', 'Section Heading')}
                    title="Section Heading"
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#d6c5b3] bg-white px-2.5 text-xs font-bold text-[#251307] hover:bg-amber-50 cursor-pointer"
                  >
                    <Heading2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Heading</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => insertIntoBody('\n\n> ', '\n', 'Literary quote or insight')}
                    title="Quote block"
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#d6c5b3] bg-white px-2.5 text-xs font-bold text-[#251307] hover:bg-amber-50 cursor-pointer"
                  >
                    <Quote className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Quote</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => insertIntoBody('\n\n- ', '\n- ', 'Bullet point')}
                    title="Bullet list"
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#d6c5b3] bg-white px-2.5 text-xs font-bold text-[#251307] hover:bg-amber-50 cursor-pointer"
                  >
                    <List className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Bullets</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => insertIntoBody('\n\n1. ', '\n2. ', 'Numbered point')}
                    title="Numbered list"
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#d6c5b3] bg-white px-2.5 text-xs font-bold text-[#251307] hover:bg-amber-50 cursor-pointer"
                  >
                    <ListOrdered className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Numbered</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const next = !showTamilBar;
                      setShowTamilBar(next);
                      if (next && !String(postForm.fontFamily || '').startsWith('tamil')) {
                        setPostForm((f) => ({ ...f, fontFamily: 'tamil-sans' }));
                      }
                    }}
                    className={`inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-xs font-extrabold cursor-pointer ${
                      showTamilBar
                        ? 'border-[#be123c] bg-[#be123c] text-white'
                        : 'border-[#d6c5b3] bg-white text-[#251307] hover:bg-amber-50'
                    }`}
                  >
                    <Type className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>தமிழ் / Tamil</span>
                  </button>
                </div>

                {showTamilBar && (
                  <div className="flex flex-wrap gap-1 rounded-xl border border-amber-300 bg-amber-50/90 p-2">
                    <span className="me-1 self-center text-[10px] font-extrabold uppercase text-amber-900">
                      Quick Tamil Letters:
                    </span>
                    {TAMIL_QUICK_CHARS.map((ch) => (
                      <button
                        key={ch}
                        type="button"
                        onClick={() => insertIntoBody(ch, '', '')}
                        className="flex h-7 min-w-7 items-center justify-center rounded-md border border-amber-300 bg-white px-1.5 text-xs font-bold text-[#251307] hover:bg-amber-200 cursor-pointer"
                        style={{ fontFamily: '"Noto Sans Tamil", sans-serif' }}
                      >
                        {ch}
                      </button>
                    ))}
                  </div>
                )}

                {/* Word File Format (Download Template & Import .docx / .doc for Selected Style) */}
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300/70 bg-amber-50/80 px-3 py-2">
                  <div className="flex items-center gap-2 text-xs font-extrabold text-[#3f210e]">
                    <FileText className="h-4 w-4 text-amber-800" aria-hidden="true" />
                    <span>Word File Format ({(BLOG_READING_STYLES.find((s) => s.id === (postForm.readingStyle || 'newspaper')) || BLOG_READING_STYLES[0]).label})</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        downloadWordStyleTemplate(postForm);
                        flashNotice('Downloaded Word template for this style!');
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#3f210e] bg-white px-3 py-1 text-[11px] font-extrabold text-[#3f210e] hover:bg-amber-100 cursor-pointer"
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Download Word Template (.doc)</span>
                    </button>
                    <label className="inline-flex items-center gap-1.5 rounded-full bg-[#3f210e] px-3 py-1 text-[11px] font-extrabold text-white hover:bg-[#572f16] cursor-pointer">
                      <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Upload Word File (.docx / .doc)</span>
                      <input
                        type="file"
                        accept=".docx,.doc,.txt,.md"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          e.target.value = '';
                          if (!file) return;
                          try {
                            const parsed = await parseBlogWordFile(file);
                            setPostForm((f) => ({
                              ...f,
                              title: parsed.title || f.title,
                              category: parsed.category || f.category,
                              excerpt: parsed.excerpt || f.excerpt,
                              readingStyle: parsed.readingStyle || f.readingStyle,
                              body: parsed.body || f.body,
                            }));
                            flashNotice(`Imported "${file.name}" into essay editor!`);
                          } catch (err) {
                            flashNotice(err?.message || 'Could not parse that Word file.');
                          }
                        }}
                        className="sr-only"
                      />
                    </label>
                  </div>
                </div>

                <textarea
                  ref={contentTextareaRef}
                  id="blog-content-input"
                  rows={12}
                  required
                  value={postForm.body}
                  onChange={(e) => setPostForm((f) => ({ ...f, body: e.target.value }))}
                  placeholder="Write your full blog content here in English or தமிழ் (separate sections or magazine spreads with blank lines)..."
                  style={{
                    fontFamily: getEditorFontCss(postForm.fontFamily),
                    fontSize:
                      postForm.fontSize === 'large'
                        ? '20px'
                        : postForm.fontSize === 'normal'
                        ? '15px'
                        : '17px',
                  }}
                  className="w-full rounded-2xl border-2 border-[#d6c5b3] bg-white p-4 leading-relaxed text-[#1a0d06] placeholder:text-[#8c705d] focus:border-[#3f210e] focus:outline-none"
                />
              </div>

              {/* Magazine Spread Image Placeholders & Callout Format */}
              {(postForm.readingStyle === 'magazine' || postForm.readingStyle === 'comic') && (
                <div className="rounded-xl border border-rose-300 bg-rose-50/70 p-3.5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-extrabold text-[#be123c]">
                      Magazine Spread Image Placeholders &amp; Callouts
                    </p>
                    <span className="font-mono text-[10px] font-bold uppercase text-[#5a3b26]">
                      2-Page Glossy Flipbook Format
                    </span>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-3">
                    {[
                      { key: 'magazinePhoto1', label: 'Hero Spread Photo 1' },
                      { key: 'magazinePhoto2', label: 'Spotlight Photo 2' },
                      { key: 'magazinePhoto3', label: 'Inset Photo 3' },
                    ].map((slot) => (
                      <div key={slot.key} className="space-y-1.5 rounded-lg border border-rose-200 bg-white p-2.5">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[10px] font-extrabold uppercase text-[#5a3b26]">
                            {slot.label}
                          </span>
                          <label className="cursor-pointer rounded-full bg-[#be123c] px-2 py-0.5 text-[10px] font-bold text-white hover:bg-[#9f1239]">
                            Upload
                            <input
                              type="file"
                              accept="image/*"
                              className="sr-only"
                              onChange={async (e) => {
                                const file = e.target.files?.[0];
                                if (!file) return;
                                const dataUrl = await compressAndReadImageFile(file);
                                setPostForm((f) => ({ ...f, [slot.key]: dataUrl }));
                              }}
                            />
                          </label>
                        </div>
                        <div className="aspect-[16/10] w-full overflow-hidden rounded border border-dashed border-rose-300 bg-rose-50/50">
                          <img
                            src={postForm[slot.key] || postForm.coverImage || './blog-arc-1.jpg'}
                            alt={slot.label}
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <input
                          type="text"
                          value={postForm[slot.key] || ''}
                          onChange={(e) => setPostForm((f) => ({ ...f, [slot.key]: e.target.value }))}
                          placeholder="Or paste image URL..."
                          className="clay-input min-h-8! py-1! text-[11px]!"
                        />
                      </div>
                    ))}
                  </div>

                  <div className="grid gap-2 sm:grid-cols-2">
                    <div>
                      <label className="mb-0.5 block text-[10px] font-bold uppercase text-[#5a3b26]">
                        Hero Top-Right Pull Quote
                      </label>
                      <input
                        type="text"
                        value={postForm.magazineQuote || ''}
                        onChange={(e) => setPostForm((f) => ({ ...f, magazineQuote: e.target.value }))}
                        placeholder="Italic quote displayed over top-right hero photo..."
                        className="clay-input min-h-9! py-1! text-xs!"
                      />
                    </div>
                    <div>
                      <label className="mb-0.5 block text-[10px] font-bold uppercase text-[#5a3b26]">
                        Sidebar Box Title (e.g. At a glance)
                      </label>
                      <input
                        type="text"
                        value={postForm.magazineCalloutTitle || ''}
                        onChange={(e) =>
                          setPostForm((f) => ({ ...f, magazineCalloutTitle: e.target.value }))
                        }
                        placeholder="At a glance"
                        className="clay-input min-h-9! py-1! text-xs!"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="mb-0.5 block text-[10px] font-bold uppercase text-[#5a3b26]">
                      Sidebar Callout Bullet Points (one per line)
                    </label>
                    <textarea
                      rows={3}
                      value={postForm.magazineCalloutText || ''}
                      onChange={(e) =>
                        setPostForm((f) => ({ ...f, magazineCalloutText: e.target.value }))
                      }
                      placeholder="- Highlight 1&#10;- Highlight 2&#10;- Highlight 3"
                      className="clay-input text-xs!"
                    />
                  </div>
                </div>
              )}

              {/* Connected YouTube / Instagram / External Website Links */}
              <div className="rounded-xl border border-[#e5d5c5] bg-[#faf4ec] p-3 space-y-2">
                <p className="text-xs font-extrabold text-[#3f210e]">
                  Attach YouTube, Instagram &amp; Website Links to Post
                </p>
                <div className="grid gap-2 sm:grid-cols-2">
                  <input
                    type="text"
                    value={postForm.youtubeUrl}
                    onChange={(e) => setPostForm((f) => ({ ...f, youtubeUrl: e.target.value }))}
                    placeholder="YouTube Video / Channel URL"
                    className="clay-input min-h-9! py-1! text-xs!"
                  />
                  <input
                    type="text"
                    value={postForm.youtubeLabel}
                    onChange={(e) => setPostForm((f) => ({ ...f, youtubeLabel: e.target.value }))}
                    placeholder="YouTube Button Label"
                    className="clay-input min-h-9! py-1! text-xs!"
                  />
                  <input
                    type="text"
                    value={postForm.instagramUrl}
                    onChange={(e) => setPostForm((f) => ({ ...f, instagramUrl: e.target.value }))}
                    placeholder="Instagram Post / Reel URL"
                    className="clay-input min-h-9! py-1! text-xs!"
                  />
                  <input
                    type="text"
                    value={postForm.instagramLabel}
                    onChange={(e) => setPostForm((f) => ({ ...f, instagramLabel: e.target.value }))}
                    placeholder="Instagram Label (@mizpahrobin)"
                    className="clay-input min-h-9! py-1! text-xs!"
                  />
                  <input
                    type="text"
                    value={postForm.websiteUrl}
                    onChange={(e) => setPostForm((f) => ({ ...f, websiteUrl: e.target.value }))}
                    placeholder="Other Website / Journal URL"
                    className="clay-input min-h-9! py-1! text-xs!"
                  />
                  <input
                    type="text"
                    value={postForm.websiteLabel}
                    onChange={(e) => setPostForm((f) => ({ ...f, websiteLabel: e.target.value }))}
                    placeholder="Website Button Label"
                    className="clay-input min-h-9! py-1! text-xs!"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="flex min-h-10 w-full items-center justify-center gap-2 rounded-full bg-[#3f210e] text-xs font-extrabold text-white shadow cursor-pointer"
              >
                <Save className="h-4 w-4" aria-hidden="true" />
                <span>{editingPostId ? 'Save Essay Changes' : 'Publish Blog Essay'}</span>
              </button>

              {/* Customizable Format Headings & Editorial Options */}
              <div className="rounded-xl border border-[#e5d5c5] bg-[#faf4ec] p-3.5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-extrabold text-[#3f210e]">
                    {postForm.readingStyle === 'magazine' || postForm.readingStyle === 'comic'
                      ? 'Magazine Spread & Editorial Options (Customizable)'
                      : postForm.readingStyle === 'research'
                        ? 'Research Monograph & Abstract Options (Customizable)'
                        : postForm.readingStyle === 'poetry'
                          ? "Poetry Chapbook & Poet's Note Options (Customizable)"
                          : postForm.readingStyle === 'movie'
                            ? 'Movie Theater Screen & Review Options (Customizable)'
                            : 'Newspaper Masthead & Headings (Customizable)'}
                  </p>
                  <span className="font-mono text-[10px] font-bold uppercase text-amber-800">
                    Saves Live to{' '}
                    {(
                      BLOG_READING_STYLES.find(
                        (s) => s.id === (postForm.readingStyle || 'newspaper')
                      ) || BLOG_READING_STYLES[0]
                    ).label}
                  </span>
                </div>

                {(postForm.readingStyle || 'newspaper') === 'newspaper' && (
                  <div className="grid gap-2 sm:grid-cols-2">
                    <div>
                      <label className="mb-0.5 block text-[10px] font-bold uppercase text-[#5a3b26]">
                        Masthead Subtitle (Top Kicker)
                      </label>
                      <input
                        type="text"
                        value={blogData?.newspaperSubtitle ?? 'The Mizpah Chronicle • Literary Broadsheet'}
                        onChange={(e) =>
                          onUpdateBlogData((prev) => ({ ...prev, newspaperSubtitle: e.target.value }))
                        }
                        className="clay-input min-h-9! py-1! text-xs!"
                      />
                    </div>
                    <div>
                      <label className="mb-0.5 block text-[10px] font-bold uppercase text-[#5a3b26]">
                        Main Newspaper Heading
                      </label>
                      <input
                        type="text"
                        value={blogData?.newspaperTitle ?? 'The Newspaper'}
                        onChange={(e) =>
                          onUpdateBlogData((prev) => ({ ...prev, newspaperTitle: e.target.value }))
                        }
                        className="clay-input min-h-9! py-1! text-xs!"
                      />
                    </div>
                    <div>
                      <label className="mb-0.5 block text-[10px] font-bold uppercase text-[#5a3b26]">
                        Byline / Author Strip
                      </label>
                      <input
                        type="text"
                        value={
                          blogData?.newspaperByline ??
                          'By Mizpah R • Assistant Professor & Doctoral Scholar'
                        }
                        onChange={(e) =>
                          onUpdateBlogData((prev) => ({ ...prev, newspaperByline: e.target.value }))
                        }
                        className="clay-input min-h-9! py-1! text-xs!"
                      />
                    </div>
                    <div>
                      <label className="mb-0.5 block text-[10px] font-bold uppercase text-[#5a3b26]">
                        Right Dateline Tag
                      </label>
                      <input
                        type="text"
                        value={blogData?.newspaperRightTag ?? 'Full-Page Editorial Dispatch'}
                        onChange={(e) =>
                          onUpdateBlogData((prev) => ({ ...prev, newspaperRightTag: e.target.value }))
                        }
                        className="clay-input min-h-9! py-1! text-xs!"
                      />
                    </div>
                    <div>
                      <label className="mb-0.5 block text-[10px] font-bold uppercase text-[#5a3b26]">
                        Editorial Note Box Heading
                      </label>
                      <input
                        type="text"
                        value={blogData?.newspaperNoteTitle ?? 'Editorial Note & Context'}
                        onChange={(e) =>
                          onUpdateBlogData((prev) => ({ ...prev, newspaperNoteTitle: e.target.value }))
                        }
                        className="clay-input min-h-9! py-1! text-xs!"
                      />
                    </div>
                    <div>
                      <label className="mb-0.5 block text-[10px] font-bold uppercase text-[#5a3b26]">
                        Story Kicker (This Essay Only)
                      </label>
                      <input
                        type="text"
                        value={postForm.newspaperKicker || ''}
                        onChange={(e) =>
                          setPostForm((f) => ({ ...f, newspaperKicker: e.target.value }))
                        }
                        placeholder={`Featured ${postForm.category} Story`}
                        className="clay-input min-h-9! py-1! text-xs!"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label htmlFor="blog-editorial-note-input" className="mb-0.5 block text-[10px] font-bold uppercase text-[#5a3b26]">
                        Editorial Note Content (Paper View — This Essay)
                      </label>
                      <textarea
                        id="blog-editorial-note-input"
                        rows={2}
                        value={postForm.newspaperNote || ''}
                        onChange={(e) =>
                          setPostForm((f) => ({ ...f, newspaperNote: e.target.value }))
                        }
                        placeholder={postForm.excerpt || 'Write or edit the editorial note shown in the paper view...'}
                        className="clay-input text-xs!"
                      />
                    </div>
                  </div>
                )}

                {(postForm.readingStyle === 'magazine' || postForm.readingStyle === 'comic') && (
                  <div className="grid gap-2 sm:grid-cols-2">
                    <div>
                      <label className="mb-0.5 block text-[10px] font-bold uppercase text-[#5a3b26]">
                        Callout Box Heading (This Essay)
                      </label>
                      <input
                        type="text"
                        value={postForm.magazineCalloutTitle || ''}
                        onChange={(e) =>
                          setPostForm((f) => ({ ...f, magazineCalloutTitle: e.target.value }))
                        }
                        placeholder="At a glance"
                        className="clay-input min-h-9! py-1! text-xs!"
                      />
                    </div>
                    <div>
                      <label className="mb-0.5 block text-[10px] font-bold uppercase text-[#5a3b26]">
                        Pull Quote / Editorial Note (This Essay)
                      </label>
                      <input
                        type="text"
                        value={postForm.magazineQuote || ''}
                        onChange={(e) =>
                          setPostForm((f) => ({ ...f, magazineQuote: e.target.value }))
                        }
                        placeholder={postForm.excerpt || 'Featured editorial pull quote...'}
                        className="clay-input min-h-9! py-1! text-xs!"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="mb-0.5 block text-[10px] font-bold uppercase text-[#5a3b26]">
                        Callout Bullet Points (One per line — This Essay)
                      </label>
                      <textarea
                        rows={2}
                        value={postForm.magazineCalloutText || ''}
                        onChange={(e) =>
                          setPostForm((f) => ({ ...f, magazineCalloutText: e.target.value }))
                        }
                        placeholder="Line 1&#10;Line 2&#10;Line 3"
                        className="clay-input text-xs!"
                      />
                    </div>
                    <div>
                      <label className="mb-0.5 block text-[10px] font-bold uppercase text-[#5a3b26]">
                        Spread Photo 2 URL (Optional)
                      </label>
                      <input
                        type="text"
                        value={postForm.magazinePhoto2 || ''}
                        onChange={(e) =>
                          setPostForm((f) => ({ ...f, magazinePhoto2: e.target.value }))
                        }
                        placeholder="./blog-hero.jpg"
                        className="clay-input min-h-9! py-1! text-xs!"
                      />
                    </div>
                    <div>
                      <label className="mb-0.5 block text-[10px] font-bold uppercase text-[#5a3b26]">
                        Spread Photo 3 URL (Optional)
                      </label>
                      <input
                        type="text"
                        value={postForm.magazinePhoto3 || ''}
                        onChange={(e) =>
                          setPostForm((f) => ({ ...f, magazinePhoto3: e.target.value }))
                        }
                        placeholder="./blog-arc-2.jpg"
                        className="clay-input min-h-9! py-1! text-xs!"
                      />
                    </div>
                  </div>
                )}

                {postForm.readingStyle === 'research' && (
                  <div className="grid gap-2 sm:grid-cols-2">
                    <div>
                      <label className="mb-0.5 block text-[10px] font-bold uppercase text-[#5a3b26]">
                        Monograph Header Tag
                      </label>
                      <input
                        type="text"
                        value={blogData?.researchHeaderTag ?? 'Peer-Style Research Monograph'}
                        onChange={(e) =>
                          onUpdateBlogData((prev) => ({ ...prev, researchHeaderTag: e.target.value }))
                        }
                        className="clay-input min-h-9! py-1! text-xs!"
                      />
                    </div>
                    <div>
                      <label className="mb-0.5 block text-[10px] font-bold uppercase text-[#5a3b26]">
                        Author &amp; Affiliation Line
                      </label>
                      <input
                        type="text"
                        value={
                          blogData?.researchByline ??
                          'Mizpah R • Department of English, Manonmaniam Sundaranar University'
                        }
                        onChange={(e) =>
                          onUpdateBlogData((prev) => ({ ...prev, researchByline: e.target.value }))
                        }
                        className="clay-input min-h-9! py-1! text-xs!"
                      />
                    </div>
                    <div>
                      <label className="mb-0.5 block text-[10px] font-bold uppercase text-[#5a3b26]">
                        Abstract Box Heading
                      </label>
                      <input
                        type="text"
                        value={blogData?.researchAbstractTitle ?? 'Abstract'}
                        onChange={(e) =>
                          onUpdateBlogData((prev) => ({ ...prev, researchAbstractTitle: e.target.value }))
                        }
                        className="clay-input min-h-9! py-1! text-xs!"
                      />
                    </div>
                    <div>
                      <label className="mb-0.5 block text-[10px] font-bold uppercase text-[#5a3b26]">
                        Monograph Tag Override (This Essay Only)
                      </label>
                      <input
                        type="text"
                        value={postForm.researchHeaderTag || ''}
                        onChange={(e) =>
                          setPostForm((f) => ({ ...f, researchHeaderTag: e.target.value }))
                        }
                        placeholder="Leave blank to use default header tag"
                        className="clay-input min-h-9! py-1! text-xs!"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="mb-0.5 block text-[10px] font-bold uppercase text-[#5a3b26]">
                        Abstract / Editorial Note Content (This Essay)
                      </label>
                      <textarea
                        rows={2}
                        value={postForm.researchAbstract || ''}
                        onChange={(e) =>
                          setPostForm((f) => ({ ...f, researchAbstract: e.target.value }))
                        }
                        placeholder={postForm.excerpt || 'Write or edit the abstract/editorial note for this research article...'}
                        className="clay-input text-xs!"
                      />
                    </div>
                  </div>
                )}

                {postForm.readingStyle === 'poetry' && (
                  <div className="grid gap-2 sm:grid-cols-2">
                    <div>
                      <label className="mb-0.5 block text-[10px] font-bold uppercase text-[#5a3b26]">
                        Poet Byline
                      </label>
                      <input
                        type="text"
                        value={blogData?.poetryByline ?? 'by Mizpah R'}
                        onChange={(e) =>
                          onUpdateBlogData((prev) => ({ ...prev, poetryByline: e.target.value }))
                        }
                        className="clay-input min-h-9! py-1! text-xs!"
                      />
                    </div>
                    <div>
                      <label className="mb-0.5 block text-[10px] font-bold uppercase text-[#5a3b26]">
                        Chapbook Top Kicker (This Essay Only)
                      </label>
                      <input
                        type="text"
                        value={postForm.poetryKicker || ''}
                        onChange={(e) =>
                          setPostForm((f) => ({ ...f, poetryKicker: e.target.value }))
                        }
                        placeholder={`${postForm.category} • ${postForm.date || 'Today'}`}
                        className="clay-input min-h-9! py-1! text-xs!"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="mb-0.5 block text-[10px] font-bold uppercase text-[#5a3b26]">
                        Poet&apos;s Note / Dedication (This Essay)
                      </label>
                      <textarea
                        rows={2}
                        value={postForm.poetryNote || ''}
                        onChange={(e) =>
                          setPostForm((f) => ({ ...f, poetryNote: e.target.value }))
                        }
                        placeholder="Optional epigraph, dedication, or editorial note..."
                        className="clay-input text-xs!"
                      />
                    </div>
                  </div>
                )}

                {postForm.readingStyle === 'movie' && (
                  <div className="grid gap-2 sm:grid-cols-2">
                    <div>
                      <label className="mb-0.5 block text-[10px] font-bold uppercase text-[#5a3b26]">
                        Theater Marquee Header
                      </label>
                      <input
                        type="text"
                        value={blogData?.movieMarqueeTitle ?? 'Now Showing • Theater Screen Film Review'}
                        onChange={(e) =>
                          onUpdateBlogData((prev) => ({ ...prev, movieMarqueeTitle: e.target.value }))
                        }
                        className="clay-input min-h-9! py-1! text-xs!"
                      />
                    </div>
                    <div>
                      <label className="mb-0.5 block text-[10px] font-bold uppercase text-[#5a3b26]">
                        Review Section Heading
                      </label>
                      <input
                        type="text"
                        value={blogData?.movieReviewHeading ?? 'Film Criticism & Audience Notes'}
                        onChange={(e) =>
                          onUpdateBlogData((prev) => ({ ...prev, movieReviewHeading: e.target.value }))
                        }
                        className="clay-input min-h-9! py-1! text-xs!"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="mb-0.5 block text-[10px] font-bold uppercase text-[#5a3b26]">
                        Editorial / Critic&apos;s Note (This Essay)
                      </label>
                      <textarea
                        rows={2}
                        value={postForm.movieNote || ''}
                        onChange={(e) =>
                          setPostForm((f) => ({ ...f, movieNote: e.target.value }))
                        }
                        placeholder={postForm.excerpt || 'Write or edit the critic note below the film title...'}
                        className="clay-input text-xs!"
                      />
                    </div>
                  </div>
                )}
              </div>
            </form>

            {/* Existing Posts List */}
            <div className="rounded-2xl border border-[#e3d4c3] bg-white p-5 shadow-xs lg:col-span-5">
              <h3 className="text-sm font-extrabold">
                Published Posts ({(blog.posts || []).length})
              </h3>
              <ul className="mt-3 max-h-[430px] space-y-2.5 overflow-y-auto pe-1" role="list">
                {(blog.posts || []).map((post) => (
                  <li
                    key={post.id}
                    className="flex items-center justify-between gap-2.5 rounded-xl border border-[#eadfd2] bg-[#fdfaf5] p-2.5 text-xs"
                  >
                    <img
                      src={post.coverImage || './blog-arc-1.jpg'}
                      alt=""
                      className="h-11 w-14 rounded-lg object-cover shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 font-bold text-[#251307]">{post.title}</p>
                      <p className="text-[10px] text-[#7a5f4b]">
                        {post.day || getDayNameFromIsoDate(post.date)}, {formatReadableBlogDate(post.date)} • {post.category}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingPostId(post.id);
                          setPostForm({ ...getEmptyPost(), ...post });
                        }}
                        aria-label={`Edit ${post.title}`}
                        className="flex h-7 w-7 items-center justify-center rounded-full bg-amber-100 text-amber-900 hover:bg-amber-200 cursor-pointer"
                      >
                        <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeletePost(post.id)}
                        aria-label={`Delete ${post.title}`}
                        className="flex h-7 w-7 items-center justify-center rounded-full bg-rose-100 text-rose-700 hover:bg-rose-200 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            {showLivePreview && (
              <div className="lg:col-span-12 overflow-hidden rounded-2xl border-2 border-[#d6c5b3] bg-white shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e3d4c3] bg-[#faf4ec] px-5 py-3">
                  <div className="flex items-center gap-2">
                    <Eye className="h-4 w-4 text-[#be123c]" aria-hidden="true" />
                    <span className="text-xs font-extrabold uppercase tracking-wider text-[#3f210e]">
                      Live Formatting Preview ({(BLOG_READING_STYLES.find((s) => s.id === (postForm.readingStyle || 'newspaper')) || BLOG_READING_STYLES[0]).label})
                    </span>
                  </div>
                  <span className="font-mono text-[11px] text-[#6b4832]">
                    Updates live as you type, format, or change style
                  </span>
                </div>
                <BlogArticleReaderBody
                  post={{
                    ...postForm,
                    id: editingPostId || 'live-preview-draft',
                    title: postForm.title || 'Untitled Essay Preview',
                    excerpt:
                      postForm.excerpt ||
                      'Your summary excerpt and editorial note will appear here.',
                    newspaperNote:
                      postForm.newspaperNote ||
                      postForm.excerpt ||
                      'Your editorial note will appear here.',
                    body:
                      postForm.body ||
                      'Start typing or import a Word file above to preview your formatting live across Newspaper, Magazine, Research, Poetry, or Theater layouts.',
                  }}
                  blogMeta={blog}
                  styleMode={postForm.readingStyle === 'comic' ? 'magazine' : postForm.readingStyle || 'newspaper'}
                  embedUrl=""
                  onCloseReader={() => {}}
                />
              </div>
            )}
          </div>
        )}

        {/* TAB 2: Blog Hero Banner & 5 Curved Arc Gallery Photos */}
        {tab === 'hero' && (
          <div className="mt-5 grid gap-5 lg:grid-cols-12">
            <form
              onSubmit={handleSaveHeroConfig}
              className="space-y-3 rounded-2xl border border-[#e3d4c3] bg-white p-5 shadow-xs lg:col-span-6"
            >
              <h3 className="text-sm font-extrabold">Editorial Hero &amp; Arc Header Copy</h3>
              <input
                type="text"
                value={heroForm.promoBanner}
                onChange={(e) => setHeroForm((f) => ({ ...f, promoBanner: e.target.value }))}
                placeholder="Top Announcement Bar Text"
                className="clay-input min-h-10! py-1.5! text-xs!"
              />
              <input
                type="text"
                value={heroForm.badgeText}
                onChange={(e) => setHeroForm((f) => ({ ...f, badgeText: e.target.value }))}
                placeholder="Hero Pill Eyebrow"
                className="clay-input min-h-10! py-1.5! text-xs!"
              />
              <input
                type="text"
                value={heroForm.heroTitle}
                onChange={(e) => setHeroForm((f) => ({ ...f, heroTitle: e.target.value }))}
                placeholder="Blog Hero Headline"
                className="clay-input min-h-10! py-1.5! text-xs!"
              />
              <textarea
                rows={2}
                value={heroForm.heroSubtitle}
                onChange={(e) => setHeroForm((f) => ({ ...f, heroSubtitle: e.target.value }))}
                placeholder="Hero Subtitle"
                className="clay-input text-xs!"
              />

              {/* Blog Hero Image Uploader */}
              <div className="rounded-xl border border-[#e5d5c5] bg-[#faf4ec] p-3 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-extrabold">Blog Hero Banner Image</span>
                  <label className="inline-flex items-center gap-1.5 rounded-full bg-[#3f210e] px-3 py-1 text-[11px] font-bold text-white cursor-pointer">
                    <Camera className="h-3 w-3" aria-hidden="true" />
                    <span>Upload Hero Banner</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        e.target.value = '';
                        handleUploadImage(f, (url) => {
                          setHeroForm((prev) => ({ ...prev, heroImage: url }));
                          onUpdateBlogData((prev) => ({ ...prev, heroImage: url }));
                        });
                      }}
                      className="sr-only"
                    />
                  </label>
                </div>
                <div className="flex items-center gap-3">
                  <img
                    src={heroForm.heroImage || './blog-hero.jpg'}
                    alt="Blog Hero preview"
                    className="h-14 w-24 rounded-lg object-cover border border-[#d6c5b3]"
                  />
                  <input
                    type="text"
                    value={heroForm.heroImage}
                    onChange={(e) => setHeroForm((f) => ({ ...f, heroImage: e.target.value }))}
                    placeholder="Image URL"
                    className="clay-input min-h-9! py-1! text-xs!"
                  />
                </div>
              </div>

              <input
                type="text"
                value={heroForm.moodQuote}
                onChange={(e) => setHeroForm((f) => ({ ...f, moodQuote: e.target.value }))}
                placeholder="Floating Card Quote"
                className="clay-input min-h-10! py-1.5! text-xs!"
              />
              <input
                type="text"
                value={heroForm.showcaseTitle}
                onChange={(e) => setHeroForm((f) => ({ ...f, showcaseTitle: e.target.value }))}
                placeholder="Radial Arc Showcase Title"
                className="clay-input min-h-10! py-1.5! text-xs!"
              />
              <textarea
                rows={2}
                value={heroForm.showcaseSubtitle}
                onChange={(e) => setHeroForm((f) => ({ ...f, showcaseSubtitle: e.target.value }))}
                placeholder="Radial Arc Showcase Subtitle"
                className="clay-input text-xs!"
              />

              <button
                type="submit"
                className="flex min-h-10 w-full items-center justify-center gap-2 rounded-full bg-[#3f210e] text-xs font-extrabold text-white shadow cursor-pointer"
              >
                <Save className="h-4 w-4" aria-hidden="true" />
                <span>Save Hero &amp; Arc Text</span>
              </button>
            </form>

            {/* Live Clockwork Dial Cards Sync (from Essays & Post Photos) */}
            <div className="rounded-2xl border border-[#e3d4c3] bg-white p-5 shadow-xs lg:col-span-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-extrabold">Clockwork Dial Card Photos</h3>
                  <p className="mt-0.5 text-xs text-[#755b49]">
                    Each rotating clock-dial card opens its linked blog essay when touched.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setTab('posts')}
                  className="rounded-full bg-amber-100 px-3 py-1 text-[11px] font-bold text-amber-900 hover:bg-amber-200 cursor-pointer"
                >
                  Write / Edit Posts
                </button>
              </div>

              <div className="mt-4 max-h-96 space-y-3 overflow-y-auto pe-1">
                {(blog.posts || []).map((post) => (
                  <div
                    key={post.id}
                    className="flex items-center gap-3 rounded-xl border border-[#eadfd2] bg-[#fdfaf5] p-3"
                  >
                    <img
                      src={post.coverImage || './blog-arc-1.jpg'}
                      alt={post.title}
                      className="h-14 w-14 rounded-xl object-cover border border-[#d6c5b3] shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-1 text-xs font-extrabold text-[#251307]">{post.title}</p>
                      <p className="text-[11px] text-[#755b49]">
                        {post.day || getDayNameFromIsoDate(post.date)}, {formatReadableBlogDate(post.date)} • {post.category}
                      </p>
                    </div>
                    <label className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#3f210e] px-3 py-1.5 text-[11px] font-bold text-white cursor-pointer">
                      <ImagePlus className="h-3 w-3" aria-hidden="true" />
                      <span>Upload</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          e.target.value = '';
                          handleUploadImage(f, (url) => {
                            onUpdateBlogData((prev) => ({
                              ...prev,
                              posts: (prev.posts || []).map((p) =>
                                p.id === post.id ? { ...p, coverImage: url } : p
                              ),
                            }));
                          });
                        }}
                        className="sr-only"
                      />
                    </label>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: YouTube, Instagram & Other Website Social Links */}
        {tab === 'social' && (
          <div className="mt-5 grid gap-5 lg:grid-cols-12">
            <form
              onSubmit={handleSaveSocialChannel}
              className="space-y-3 rounded-2xl border border-[#e3d4c3] bg-white p-5 shadow-xs lg:col-span-6"
            >
              <h3 className="text-sm font-extrabold">
                {editingSocialIndex !== null
                  ? 'Edit Social / Website Link'
                  : 'Add YouTube, Instagram or Website Link'}
              </h3>

              {/* 1-Click Presets */}
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setSocialForm({
                      platform: 'YouTube',
                      label: 'YouTube Channel',
                      handle: '@mizpahrobin',
                      url: 'https://www.youtube.com/@mizpahrobin',
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-3 py-1 text-[11px] font-bold text-rose-800 border border-rose-200 cursor-pointer"
                >
                  <YouTubeIcon className="h-3 w-3" aria-hidden="true" />
                  <span>+ YouTube Preset</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setSocialForm({
                      platform: 'Instagram',
                      label: 'Instagram',
                      handle: '@mizpahrobin',
                      url: 'https://www.instagram.com/',
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-full bg-pink-50 px-3 py-1 text-[11px] font-bold text-pink-800 border border-pink-200 cursor-pointer"
                >
                  <InstagramIcon className="h-3 w-3" aria-hidden="true" />
                  <span>+ Instagram Preset</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setSocialForm({
                      platform: 'Website',
                      label: 'Academic Website',
                      handle: 'Personal / University Page',
                      url: 'https://',
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1 text-[11px] font-bold text-amber-900 border border-amber-200 cursor-pointer"
                >
                  <Globe className="h-3 w-3" aria-hidden="true" />
                  <span>+ Other Website</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  value={socialForm.platform}
                  onChange={(e) => setSocialForm((f) => ({ ...f, platform: e.target.value }))}
                  placeholder="Platform (YouTube / Instagram / Website)"
                  className="clay-input min-h-10! py-1.5! text-xs!"
                />
                <input
                  type="text"
                  required
                  value={socialForm.label}
                  onChange={(e) => setSocialForm((f) => ({ ...f, label: e.target.value }))}
                  placeholder="Display Name *"
                  className="clay-input min-h-10! py-1.5! text-xs!"
                />
              </div>

              <input
                type="text"
                value={socialForm.handle}
                onChange={(e) => setSocialForm((f) => ({ ...f, handle: e.target.value }))}
                placeholder="Handle / Tagline (e.g. @mizpahrobin)"
                className="clay-input min-h-10! py-1.5! text-xs!"
              />

              <input
                type="url"
                required
                value={socialForm.url}
                onChange={(e) => setSocialForm((f) => ({ ...f, url: e.target.value }))}
                placeholder="Live Link URL (https://...) *"
                className="clay-input min-h-10! py-1.5! text-xs!"
              />

              <button
                type="submit"
                className="flex min-h-10 w-full items-center justify-center gap-2 rounded-full bg-[#3f210e] text-xs font-extrabold text-white shadow cursor-pointer"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>
                  {editingSocialIndex !== null ? 'Save Social Link' : 'Add Live Social / Website'}
                </span>
              </button>
            </form>

            <div className="rounded-2xl border border-[#e3d4c3] bg-white p-5 shadow-xs lg:col-span-6">
              <h3 className="text-sm font-extrabold">
                Active Blog &amp; Social Media Links ({(blog.socialChannels || []).length})
              </h3>
              <ul className="mt-3 max-h-80 space-y-2 overflow-y-auto pe-1" role="list">
                {(blog.socialChannels || []).map((ch, idx) => (
                  <li
                    key={ch.id || idx}
                    className="flex items-center justify-between gap-2 rounded-xl border border-[#eadfd2] bg-[#fdfaf5] p-3 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-extrabold text-[#251307]">
                        {ch.label} <span className="text-amber-800">({ch.platform})</span>
                      </p>
                      <p className="truncate font-mono text-[11px] text-[#755b49]">{ch.url}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingSocialIndex(idx);
                          setSocialForm({ ...EMPTY_SOCIAL, ...ch });
                        }}
                        aria-label={`Edit ${ch.label}`}
                        className="flex h-7 w-7 items-center justify-center rounded-full bg-amber-100 text-amber-900 hover:bg-amber-200 cursor-pointer"
                      >
                        <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteSocial(idx)}
                        aria-label={`Remove ${ch.label}`}
                        className="flex h-7 w-7 items-center justify-center rounded-full bg-rose-100 text-rose-700 hover:bg-rose-200 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {/* TAB 4: Main Portfolio Landing Portrait Upload */}
        {tab === 'portrait' && (
          <div className="mt-5 rounded-2xl border border-[#e3d4c3] bg-white p-6 shadow-xs">
            <div className="flex flex-wrap items-center gap-6">
              <img
                src={heroImage || './hero-character.jpg'}
                alt="Main portfolio landing portrait"
                className="h-44 w-44 rounded-3xl border-2 border-[#e3d4c3] object-cover shadow-md"
              />
              <div className="max-w-md space-y-3">
                <h3 className="text-lg font-extrabold">Update Landing Page Hero Portrait</h3>
                <p className="text-xs leading-relaxed text-[#6b5343]">
                  Upload your own portrait photograph for the main portfolio Hero section, or
                  restore the 3D stylized researcher illustration anytime.
                </p>
                <div className="flex flex-wrap items-center gap-2.5">
                  <label className="inline-flex min-h-10 items-center gap-2 rounded-full bg-[#3f210e] px-5 py-2 text-xs font-extrabold text-white shadow cursor-pointer">
                    <Camera className="h-4 w-4" aria-hidden="true" />
                    <span>Upload New Landing Image</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        e.target.value = '';
                        handleUploadImage(f, (url) => {
                          if (onUpdateHeroImage) onUpdateHeroImage(url);
                        });
                      }}
                      className="sr-only"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      if (onUpdateHeroImage) onUpdateHeroImage('./hero-character.jpg');
                      flashNotice('Restored default 3D researcher character!');
                    }}
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-[#d6c5b3] bg-[#faf5ee] px-4 py-2 text-xs font-bold text-[#3f210e] hover:bg-[#efe4d6] cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Restore 3D Illustration</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </dialog>
  );
}
