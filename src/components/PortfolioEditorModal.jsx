import { useEffect, useRef, useState } from 'react';
import { Camera, Edit3, Globe, Plus, Save, Trash2, X } from 'lucide-react';
import { InstagramIcon, YouTubeIcon } from './SocialBrandIcons';
import { compressAndReadImageFile } from '../utils/imageUpload';

const PORTFOLIO_SECTIONS = [
  { id: 'profile', label: 'Profile & Bio / Research Interests' },
  { id: 'socialLinks', label: 'Social Media & Academic Live Links' },
  { id: 'references', label: 'Contact — Academic References' },
  { id: 'journalArticles', label: 'Publications — Journal Articles' },
  { id: 'proceedingsChapters', label: 'Publications — Proceedings & Chapters' },
  { id: 'papersPresented', label: 'Papers Presented' },
  { id: 'education', label: 'About — Educational Qualifications' },
  { id: 'experience', label: 'About — Teaching & Research Experience' },
  { id: 'talksAndProjects', label: 'Talks, Projects & Digital Content' },
  { id: 'certifications', label: 'Credentials — Certifications' },
  { id: 'fdps', label: 'Credentials — FDPs Attended' },
  { id: 'workshops', label: 'Credentials — Workshops & Training' },
  { id: 'awards', label: 'Credentials — Awards & Fellowships' },
  { id: 'positionsAndMemberships', label: 'Credentials — Positions & Memberships' },
];

function getEmptyForm(section) {
  switch (section) {
    case 'socialLinks':
      return { label: '', handle: '', url: 'https://' };
    case 'references':
      return {
        role: 'Referee',
        name: '',
        credentials: 'MA, MPhil, PhD',
        designation: '',
        institution: '',
        email: '',
      };
    case 'journalArticles':
    case 'proceedingsChapters':
      return { year: '2026', authors: 'Mizpah, R.', title: '', venue: '', doi: '', tags: 'Peer-Reviewed' };
    case 'papersPresented':
      return { year: '2026', scope: 'International', title: '', forum: '' };
    case 'education':
      return { period: '2026', degree: '', badge: '', institution: '', detail: '' };
    case 'experience':
      return { category: 'Research', period: '2026 – Present', title: '', organization: '', bullets: '' };
    case 'talksAndProjects':
      return { type: 'Invited Talk', date: '2026', title: '', institution: '', description: '', link: '', linkLabel: '' };
    case 'certifications':
      return { year: '2026', course: '', badge: '', provider: 'NPTEL – IIT' };
    case 'awards':
      return { date: '2026', title: '' };
    case 'fdps':
    case 'workshops':
    case 'positionsAndMemberships':
      return { text: '' };
    default:
      return {};
  }
}

export default function PortfolioEditorModal({
  open,
  initialSection = 'journalArticles',
  data,
  onUpdateData,
  onResetData,
  onClose,
}) {
  const dialogRef = useRef(null);
  const [section, setSection] = useState(initialSection);
  const [editingIndex, setEditingIndex] = useState(null);
  const [form, setForm] = useState(() => getEmptyForm(initialSection));
  const [profileForm, setProfileForm] = useState({
    role: data.profile.role,
    institution: data.profile.institution,
    location: data.profile.location,
    summary: data.profile.summary,
    interestsText: (data.profile.researchInterests || []).join(', '),
  });
  const [savedNotice, setSavedNotice] = useState('');

  useEffect(() => {
    setSection(initialSection);
    setEditingIndex(null);
    setForm(getEmptyForm(initialSection));
    setSavedNotice('');
  }, [initialSection, open]);

  useEffect(() => {
    setProfileForm({
      role: data.profile.role,
      institution: data.profile.institution,
      location: data.profile.location,
      summary: data.profile.summary,
      interestsText: (data.profile.researchInterests || []).join(', '),
      whatsappNumber: data.profile.whatsappNumber || '',
      whatsappGreeting: data.profile.whatsappGreeting || '',
      whatsappEnabled: data.profile.whatsappEnabled !== false,
    });
  }, [data.profile]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);

  const handleSelectSection = (nextSection) => {
    setSection(nextSection);
    setEditingIndex(null);
    setForm(getEmptyForm(nextSection));
    setSavedNotice('');
  };

  const handleSaveProfile = (e) => {
    e.preventDefault();
    const interests = profileForm.interestsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    onUpdateData((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        role: profileForm.role.trim(),
        institution: profileForm.institution.trim(),
        location: profileForm.location.trim(),
        summary: profileForm.summary.trim(),
        researchInterests: interests,
        whatsappNumber: (profileForm.whatsappNumber || '').trim(),
        whatsappGreeting: (profileForm.whatsappGreeting || '').trim(),
        whatsappEnabled: profileForm.whatsappEnabled !== false,
      },
    }));
    setSavedNotice('Profile & Research Interests updated!');
  };

  const items =
    section === 'socialLinks'
      ? data.profile?.academicProfiles || []
      : Array.isArray(data[section])
      ? data[section]
      : [];

  const getItemDisplayTitle = (item) => {
    if (typeof item === 'string') return item;
    if (section === 'socialLinks') return `${item.label} — ${item.url}`;
    if (section === 'references') return `${item.name} (${item.role})`;
    return item.title || item.degree || item.course || 'Item';
  };

  const handleStartEdit = (idx) => {
    const item = items[idx];
    setEditingIndex(idx);
    setSavedNotice('');
    if (typeof item === 'string') {
      setForm({ text: item });
      return;
    }
    if (section === 'journalArticles' || section === 'proceedingsChapters') {
      setForm({
        year: item.year || '',
        authors: item.authors || '',
        title: item.title || '',
        venue: item.venue || '',
        doi: item.doi || '',
        tags: (item.tags || []).join(', '),
      });
    } else if (section === 'experience') {
      setForm({
        category: item.category || 'Research',
        period: item.period || '',
        title: item.title || '',
        organization: item.organization || '',
        bullets: (item.bullets || []).join('\n'),
      });
    } else {
      setForm({ ...getEmptyForm(section), ...item });
    }
  };

  const handleDeleteItem = (idx) => {
    if (section === 'socialLinks') {
      onUpdateData((prev) => ({
        ...prev,
        profile: {
          ...prev.profile,
          academicProfiles: (prev.profile.academicProfiles || []).filter((_, i) => i !== idx),
        },
      }));
    } else {
      onUpdateData((prev) => ({
        ...prev,
        [section]: prev[section].filter((_, i) => i !== idx),
      }));
    }
    if (editingIndex === idx) {
      setEditingIndex(null);
      setForm(getEmptyForm(section));
    }
    setSavedNotice('Removed item from portfolio.');
  };

  const handleSaveItem = (e) => {
    e.preventDefault();
    let builtItem;

    if (section === 'socialLinks') {
      const cleanUrl = (form.url || '').trim();
      builtItem = {
        label: form.label.trim(),
        handle: form.handle.trim() || form.label.trim(),
        url: cleanUrl.startsWith('http') ? cleanUrl : `https://${cleanUrl}`,
      };
      onUpdateData((prev) => {
        const currentList = prev.profile.academicProfiles || [];
        const nextList =
          editingIndex !== null
            ? currentList.map((it, i) => (i === editingIndex ? builtItem : it))
            : [...currentList, builtItem];
        return {
          ...prev,
          profile: {
            ...prev.profile,
            academicProfiles: nextList,
          },
        };
      });
      setSavedNotice(
        editingIndex !== null ? 'Social / academic link updated!' : 'Live social link added!'
      );
      setEditingIndex(null);
      setForm(getEmptyForm(section));
      return;
    } else if (section === 'references') {
      builtItem = {
        role: form.role.trim() || 'Referee',
        name: form.name.trim(),
        credentials: form.credentials.trim(),
        designation: form.designation.trim(),
        institution: form.institution.trim(),
        email: form.email.trim(),
      };
    } else if (section === 'fdps' || section === 'workshops' || section === 'positionsAndMemberships') {
      if (!form.text?.trim()) return;
      builtItem = form.text.trim();
    } else if (section === 'journalArticles' || section === 'proceedingsChapters') {
      const doiClean = (form.doi || '').trim();
      builtItem = {
        id:
          editingIndex !== null && items[editingIndex]?.id
            ? items[editingIndex].id
            : `${section}-${Date.now()}`,
        year: form.year || '2026',
        authors: form.authors || 'Mizpah, R.',
        title: form.title.trim(),
        venue: form.venue.trim(),
        ...(doiClean
          ? {
              doi: doiClean.startsWith('http') ? doiClean : `https://${doiClean}`,
              doiLabel: doiClean.replace(/^https?:\/\//, ''),
            }
          : {}),
        tags: (form.tags || '')
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
      };
    } else if (section === 'papersPresented') {
      builtItem = {
        num:
          editingIndex !== null && items[editingIndex]?.num
            ? items[editingIndex].num
            : items.length + 1,
        year: form.year || '2026',
        scope: form.scope || 'International',
        title: form.title.trim(),
        forum: form.forum.trim(),
      };
    } else if (section === 'experience') {
      builtItem = {
        category: form.category || 'Research',
        period: form.period.trim(),
        title: form.title.trim(),
        organization: form.organization.trim(),
        bullets: (form.bullets || '')
          .split(/\r?\n/)
          .map((b) => b.trim())
          .filter(Boolean),
      };
    } else if (section === 'education') {
      builtItem = {
        period: form.period.trim(),
        degree: form.degree.trim(),
        badge: form.badge.trim(),
        institution: form.institution.trim(),
        detail: form.detail.trim(),
      };
    } else if (section === 'talksAndProjects') {
      builtItem = {
        type: form.type.trim() || 'Invited Talk',
        date: form.date.trim(),
        title: form.title.trim(),
        institution: form.institution.trim(),
        description: form.description.trim(),
        ...(form.link?.trim()
          ? { link: form.link.trim(), linkLabel: form.linkLabel?.trim() || 'Open Resource' }
          : {}),
      };
    } else if (section === 'certifications') {
      builtItem = {
        year: form.year.trim(),
        course: form.course.trim(),
        ...(form.badge?.trim() ? { badge: form.badge.trim() } : {}),
        provider: form.provider.trim(),
      };
    } else if (section === 'awards') {
      builtItem = {
        date: form.date.trim(),
        title: form.title.trim(),
      };
    }

    onUpdateData((prev) => {
      const currentList = prev[section] || [];
      const nextList =
        editingIndex !== null
          ? currentList.map((it, i) => (i === editingIndex ? builtItem : it))
          : [builtItem, ...currentList];
      return { ...prev, [section]: nextList };
    });

    setSavedNotice(
      editingIndex !== null ? 'Updated entry successfully!' : 'Added new entry to selected section!'
    );
    setEditingIndex(null);
    setForm(getEmptyForm(section));
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="portfolio-editor-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className="clay-dialog max-w-4xl!"
    >
      <div className="p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wider text-violet-700">
              Portfolio Content Manager
            </p>
            <h2 id="portfolio-editor-title" className="mt-1 text-2xl font-extrabold text-indigo-950">
              Add, Edit or Remove Portfolio Content
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              aria-label="Close portfolio editor"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-indigo-950 shadow-sm hover:bg-violet-100 cursor-pointer"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Target Section Selector */}
        <div className="mt-5">
          <label htmlFor="editor-section-select" className="mb-1.5 block text-xs font-extrabold uppercase tracking-wider text-violet-800">
            1. Choose Which Portfolio Section to Add / Edit / Remove
          </label>
          <select
            id="editor-section-select"
            value={section}
            onChange={(e) => handleSelectSection(e.target.value)}
            className="clay-input font-bold!"
          >
            {PORTFOLIO_SECTIONS.map((sec) => (
              <option key={sec.id} value={sec.id}>
                {sec.label}
              </option>
            ))}
          </select>
        </div>

        {savedNotice && (
          <p
            role="status"
            className="mt-4 rounded-2xl bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-800 border border-emerald-200"
          >
            {savedNotice}
          </p>
        )}

        {/* Profile & Bio Editor */}
        {section === 'profile' ? (
          <form onSubmit={handleSaveProfile} className="mt-5 space-y-3 rounded-2xl bg-white p-5 shadow-sm">
            <div>
              <label htmlFor="ed-role" className="mb-1 block text-xs font-bold text-indigo-950">
                Headline Role / Title
              </label>
              <input
                id="ed-role"
                type="text"
                value={profileForm.role}
                onChange={(e) => setProfileForm((p) => ({ ...p, role: e.target.value }))}
                className="clay-input"
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="ed-inst" className="mb-1 block text-xs font-bold text-indigo-950">
                  Institution
                </label>
                <input
                  id="ed-inst"
                  type="text"
                  value={profileForm.institution}
                  onChange={(e) => setProfileForm((p) => ({ ...p, institution: e.target.value }))}
                  className="clay-input"
                />
              </div>
              <div>
                <label htmlFor="ed-loc" className="mb-1 block text-xs font-bold text-indigo-950">
                  Location
                </label>
                <input
                  id="ed-loc"
                  type="text"
                  value={profileForm.location}
                  onChange={(e) => setProfileForm((p) => ({ ...p, location: e.target.value }))}
                  className="clay-input"
                />
              </div>
            </div>
            <div>
              <label htmlFor="ed-bio" className="mb-1 block text-xs font-bold text-indigo-950">
                Profile Bio
              </label>
              <textarea
                id="ed-bio"
                rows={3}
                value={profileForm.summary}
                onChange={(e) => setProfileForm((p) => ({ ...p, summary: e.target.value }))}
                className="clay-input"
              />
            </div>
            <div>
              <label htmlFor="ed-interests" className="mb-1 block text-xs font-bold text-indigo-950">
                Research Interests (comma-separated)
              </label>
              <input
                id="ed-interests"
                type="text"
                value={profileForm.interestsText}
                onChange={(e) => setProfileForm((p) => ({ ...p, interestsText: e.target.value }))}
                className="clay-input"
              />
            </div>

            <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-extrabold text-emerald-950">WhatsApp Agent &amp; Bot Settings</p>
                  <p className="text-[11px] text-slate-600">
                    Configure your WhatsApp number (with country code, e.g. 919876543210) for direct visitor handoff. Signed-in students always see the doubt tutor.
                  </p>
                </div>
                <label className="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-950 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={profileForm.whatsappEnabled !== false}
                    onChange={(e) => setProfileForm((p) => ({ ...p, whatsappEnabled: e.target.checked }))}
                    className="h-4 w-4 rounded border-emerald-300 text-emerald-700"
                  />
                  <span>Show chat to visitors</span>
                </label>
              </div>
              <div className="grid gap-2.5 sm:grid-cols-2">
                <div>
                  <label htmlFor="ed-wa-number" className="mb-1 block text-[11px] font-bold text-emerald-950">
                    WhatsApp Number (with country code)
                  </label>
                  <input
                    id="ed-wa-number"
                    type="text"
                    value={profileForm.whatsappNumber || ''}
                    onChange={(e) => setProfileForm((p) => ({ ...p, whatsappNumber: e.target.value }))}
                    placeholder="e.g. 919876543210"
                    className="clay-input min-h-10! py-1.5! text-xs!"
                  />
                </div>
                <div>
                  <label htmlFor="ed-wa-greeting" className="mb-1 block text-[11px] font-bold text-emerald-950">
                    Bot Welcome Message (Optional)
                  </label>
                  <input
                    id="ed-wa-greeting"
                    type="text"
                    value={profileForm.whatsappGreeting || ''}
                    onChange={(e) => setProfileForm((p) => ({ ...p, whatsappGreeting: e.target.value }))}
                    placeholder="Hi! Ask about UGC-NET coaching, Portal, or Research..."
                    className="clay-input min-h-10! py-1.5! text-xs!"
                  />
                </div>
              </div>
            </div>
            <div className="rounded-xl border border-violet-200 bg-violet-50/60 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-extrabold text-indigo-950">Landing Hero Portrait Image</p>
                  <p className="text-[11px] text-slate-600">Upload a photo or reset to the 3D scholar artwork.</p>
                </div>
                <div className="flex items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 rounded-full bg-indigo-950 px-3 py-1.5 text-[11px] font-bold text-white cursor-pointer">
                    <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Upload Image</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        e.target.value = '';
                        if (!f) return;
                        try {
                          const dataUrl = await compressAndReadImageFile(f, 1100, 0.85);
                          onUpdateData((prev) => ({
                            ...prev,
                            profile: { ...prev.profile, heroImage: dataUrl },
                          }));
                          setSavedNotice('Hero portrait image updated!');
                        } catch (err) {
                          setSavedNotice(err?.message || 'Unable to upload image.');
                        }
                      }}
                      className="sr-only"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateData((prev) => ({
                        ...prev,
                        profile: { ...prev.profile, heroImage: './hero-character.jpg' },
                      }));
                      setSavedNotice('Restored default 3D hero portrait!');
                    }}
                    className="rounded-full border border-slate-300 bg-white px-3 py-1.5 text-[11px] font-bold text-slate-700 cursor-pointer"
                  >
                    Reset
                  </button>
                </div>
              </div>
            </div>
            <div className="flex justify-end">
              <button type="submit" className="clay-pill-purple inline-flex items-center gap-2 px-6 py-2.5 text-xs font-extrabold cursor-pointer">
                <Save className="h-4 w-4" aria-hidden="true" />
                Save Profile Changes
              </button>
            </div>
          </form>
        ) : (
          <div className="mt-5 grid gap-5 lg:grid-cols-12">
            {/* Add / Edit Item Form */}
            <form
              onSubmit={handleSaveItem}
              className="space-y-3 rounded-2xl bg-white p-5 shadow-sm lg:col-span-6"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-indigo-950">
                  {editingIndex !== null ? `Editing Entry #${editingIndex + 1}` : 'Add New Entry'}
                </h3>
                {editingIndex !== null && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingIndex(null);
                      setForm(getEmptyForm(section));
                    }}
                    className="text-xs font-bold text-violet-700 underline cursor-pointer"
                  >
                    Switch to Add New
                  </button>
                )}
              </div>

              {section === 'socialLinks' && (
                <>
                  <div className="flex flex-wrap gap-1.5 pb-1">
                    <button
                      type="button"
                      onClick={() =>
                        setForm({
                          label: 'YouTube',
                          handle: '@mizpahrobin',
                          url: 'https://www.youtube.com/@mizpahrobin',
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-rose-800 border border-rose-200 cursor-pointer"
                    >
                      <YouTubeIcon className="h-3 w-3" aria-hidden="true" />
                      <span>YouTube</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setForm({
                          label: 'Instagram',
                          handle: '@mizpahrobin',
                          url: 'https://www.instagram.com/',
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-full bg-pink-50 px-2.5 py-1 text-[11px] font-bold text-pink-800 border border-pink-200 cursor-pointer"
                    >
                      <InstagramIcon className="h-3 w-3" aria-hidden="true" />
                      <span>Instagram</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setForm({
                          label: 'Personal Website',
                          handle: 'Portfolio / Blog',
                          url: 'https://',
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-900 border border-amber-200 cursor-pointer"
                    >
                      <Globe className="h-3 w-3" aria-hidden="true" />
                      <span>Other Website</span>
                    </button>
                  </div>
                  <input
                    type="text"
                    required
                    value={form.label || ''}
                    onChange={(e) => setForm((f) => ({ ...f, label: e.target.value }))}
                    placeholder="Platform Name (YouTube, Instagram, Website, LinkedIn...) *"
                    className="clay-input min-h-10! py-1.5! text-xs!"
                  />
                  <input
                    type="text"
                    value={form.handle || ''}
                    onChange={(e) => setForm((f) => ({ ...f, handle: e.target.value }))}
                    placeholder="Handle / ID (e.g. @mizpahrobin)"
                    className="clay-input min-h-10! py-1.5! text-xs!"
                  />
                  <input
                    type="url"
                    required
                    value={form.url || ''}
                    onChange={(e) => setForm((f) => ({ ...f, url: e.target.value }))}
                    placeholder="Live URL (https://...) *"
                    className="clay-input min-h-10! py-1.5! text-xs!"
                  />
                </>
              )}

              {section === 'references' && (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      required
                      value={form.role || ''}
                      onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}
                      placeholder="Role (e.g. PhD Supervisor)"
                      className="clay-input min-h-10! py-1.5! text-xs!"
                    />
                    <input
                      type="text"
                      required
                      value={form.credentials || ''}
                      onChange={(e) => setForm((f) => ({ ...f, credentials: e.target.value }))}
                      placeholder="Credentials (e.g. MA, MPhil, PhD)"
                      className="clay-input min-h-10! py-1.5! text-xs!"
                    />
                  </div>
                  <input
                    type="text"
                    required
                    value={form.name || ''}
                    onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                    placeholder="Referee Full Name *"
                    className="clay-input min-h-10! py-1.5! text-xs!"
                  />
                  <input
                    type="text"
                    required
                    value={form.designation || ''}
                    onChange={(e) => setForm((f) => ({ ...f, designation: e.target.value }))}
                    placeholder="Designation *"
                    className="clay-input min-h-10! py-1.5! text-xs!"
                  />
                  <input
                    type="text"
                    required
                    value={form.institution || ''}
                    onChange={(e) => setForm((f) => ({ ...f, institution: e.target.value }))}
                    placeholder="Institution *"
                    className="clay-input min-h-10! py-1.5! text-xs!"
                  />
                  <input
                    type="email"
                    value={form.email || ''}
                    onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                    placeholder="Email Address"
                    className="clay-input min-h-10! py-1.5! text-xs!"
                  />
                </>
              )}

              {(section === 'fdps' ||
                section === 'workshops' ||
                section === 'positionsAndMemberships') && (
                <div>
                  <label htmlFor="ed-text" className="mb-1 block text-xs font-bold text-indigo-950">
                    Entry Description *
                  </label>
                  <textarea
                    id="ed-text"
                    rows={3}
                    required
                    value={form.text || ''}
                    onChange={(e) => setForm({ text: e.target.value })}
                    placeholder="Enter full citation or programme details..."
                    className="clay-input text-xs!"
                  />
                </div>
              )}

              {(section === 'journalArticles' || section === 'proceedingsChapters') && (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      required
                      value={form.year || ''}
                      onChange={(e) => setForm((f) => ({ ...f, year: e.target.value }))}
                      placeholder="Year (e.g. 2026)"
                      className="clay-input min-h-10! py-1.5! text-xs!"
                    />
                    <input
                      type="text"
                      required
                      value={form.authors || ''}
                      onChange={(e) => setForm((f) => ({ ...f, authors: e.target.value }))}
                      placeholder="Authors"
                      className="clay-input min-h-10! py-1.5! text-xs!"
                    />
                  </div>
                  <input
                    type="text"
                    required
                    value={form.title || ''}
                    onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                    placeholder="Article / Chapter Title *"
                    className="clay-input min-h-10! py-1.5! text-xs!"
                  />
                  <input
                    type="text"
                    required
                    value={form.venue || ''}
                    onChange={(e) => setForm((f) => ({ ...f, venue: e.target.value }))}
                    placeholder="Journal / Publisher, Vol, Pages *"
                    className="clay-input min-h-10! py-1.5! text-xs!"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={form.doi || ''}
                      onChange={(e) => setForm((f) => ({ ...f, doi: e.target.value }))}
                      placeholder="DOI URL (optional)"
                      className="clay-input min-h-10! py-1.5! text-xs!"
                    />
                    <input
                      type="text"
                      value={form.tags || ''}
                      onChange={(e) => setForm((f) => ({ ...f, tags: e.target.value }))}
                      placeholder="Tags (e.g. SCOPUS, UGC-CARE)"
                      className="clay-input min-h-10! py-1.5! text-xs!"
                    />
                  </div>
                </>
              )}

              {section === 'papersPresented' && (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      required
                      value={form.year || ''}
                      onChange={(e) => setForm((f) => ({ ...f, year: e.target.value }))}
                      placeholder="Year"
                      className="clay-input min-h-10! py-1.5! text-xs!"
                    />
                    <select
                      value={form.scope || 'International'}
                      onChange={(e) => setForm((f) => ({ ...f, scope: e.target.value }))}
                      className="clay-input min-h-10! py-1.5! text-xs!"
                    >
                      <option value="International">International</option>
                      <option value="National">National</option>
                    </select>
                  </div>
                  <input
                    type="text"
                    required
                    value={form.title || ''}
                    onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                    placeholder="Paper Title *"
                    className="clay-input min-h-10! py-1.5! text-xs!"
                  />
                  <textarea
                    rows={2}
                    required
                    value={form.forum || ''}
                    onChange={(e) => setForm((f) => ({ ...f, forum: e.target.value }))}
                    placeholder="Conference Name, Venue & Dates *"
                    className="clay-input text-xs!"
                  />
                </>
              )}

              {section === 'education' && (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      required
                      value={form.period || ''}
                      onChange={(e) => setForm((f) => ({ ...f, period: e.target.value }))}
                      placeholder="Period / Year"
                      className="clay-input min-h-10! py-1.5! text-xs!"
                    />
                    <input
                      type="text"
                      value={form.badge || ''}
                      onChange={(e) => setForm((f) => ({ ...f, badge: e.target.value }))}
                      placeholder="Badge (e.g. FIRST RANK)"
                      className="clay-input min-h-10! py-1.5! text-xs!"
                    />
                  </div>
                  <input
                    type="text"
                    required
                    value={form.degree || ''}
                    onChange={(e) => setForm((f) => ({ ...f, degree: e.target.value }))}
                    placeholder="Degree Name *"
                    className="clay-input min-h-10! py-1.5! text-xs!"
                  />
                  <input
                    type="text"
                    required
                    value={form.institution || ''}
                    onChange={(e) => setForm((f) => ({ ...f, institution: e.target.value }))}
                    placeholder="Institution / University *"
                    className="clay-input min-h-10! py-1.5! text-xs!"
                  />
                  <input
                    type="text"
                    value={form.detail || ''}
                    onChange={(e) => setForm((f) => ({ ...f, detail: e.target.value }))}
                    placeholder="CGPA / Supervisor / Rank"
                    className="clay-input min-h-10! py-1.5! text-xs!"
                  />
                </>
              )}

              {section === 'experience' && (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={form.category || 'Research'}
                      onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                      className="clay-input min-h-10! py-1.5! text-xs!"
                    >
                      <option value="Research">Research</option>
                      <option value="Teaching">Teaching</option>
                      <option value="Internship">Internship</option>
                    </select>
                    <input
                      type="text"
                      required
                      value={form.period || ''}
                      onChange={(e) => setForm((f) => ({ ...f, period: e.target.value }))}
                      placeholder="Period"
                      className="clay-input min-h-10! py-1.5! text-xs!"
                    />
                  </div>
                  <input
                    type="text"
                    required
                    value={form.title || ''}
                    onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                    placeholder="Role / Position Title *"
                    className="clay-input min-h-10! py-1.5! text-xs!"
                  />
                  <input
                    type="text"
                    required
                    value={form.organization || ''}
                    onChange={(e) => setForm((f) => ({ ...f, organization: e.target.value }))}
                    placeholder="Department / Institution *"
                    className="clay-input min-h-10! py-1.5! text-xs!"
                  />
                  <textarea
                    rows={2}
                    value={form.bullets || ''}
                    onChange={(e) => setForm((f) => ({ ...f, bullets: e.target.value }))}
                    placeholder="Key responsibilities (one per line)"
                    className="clay-input text-xs!"
                  />
                </>
              )}

              {section === 'talksAndProjects' && (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      required
                      value={form.type || ''}
                      onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}
                      placeholder="Type (Invited Talk / Project)"
                      className="clay-input min-h-10! py-1.5! text-xs!"
                    />
                    <input
                      type="text"
                      required
                      value={form.date || ''}
                      onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
                      placeholder="Date"
                      className="clay-input min-h-10! py-1.5! text-xs!"
                    />
                  </div>
                  <input
                    type="text"
                    required
                    value={form.title || ''}
                    onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                    placeholder="Talk / Project Title *"
                    className="clay-input min-h-10! py-1.5! text-xs!"
                  />
                  <input
                    type="text"
                    value={form.institution || ''}
                    onChange={(e) => setForm((f) => ({ ...f, institution: e.target.value }))}
                    placeholder="Institution / Channel"
                    className="clay-input min-h-10! py-1.5! text-xs!"
                  />
                  <textarea
                    rows={2}
                    value={form.description || ''}
                    onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                    placeholder="Summary description"
                    className="clay-input text-xs!"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="url"
                      value={form.link || ''}
                      onChange={(e) => setForm((f) => ({ ...f, link: e.target.value }))}
                      placeholder="Optional URL"
                      className="clay-input min-h-10! py-1.5! text-xs!"
                    />
                    <input
                      type="text"
                      value={form.linkLabel || ''}
                      onChange={(e) => setForm((f) => ({ ...f, linkLabel: e.target.value }))}
                      placeholder="Button label"
                      className="clay-input min-h-10! py-1.5! text-xs!"
                    />
                  </div>
                </>
              )}

              {section === 'certifications' && (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      required
                      value={form.year || ''}
                      onChange={(e) => setForm((f) => ({ ...f, year: e.target.value }))}
                      placeholder="Year"
                      className="clay-input min-h-10! py-1.5! text-xs!"
                    />
                    <input
                      type="text"
                      value={form.badge || ''}
                      onChange={(e) => setForm((f) => ({ ...f, badge: e.target.value }))}
                      placeholder="Badge (e.g. Topper)"
                      className="clay-input min-h-10! py-1.5! text-xs!"
                    />
                  </div>
                  <input
                    type="text"
                    required
                    value={form.course || ''}
                    onChange={(e) => setForm((f) => ({ ...f, course: e.target.value }))}
                    placeholder="Course Name *"
                    className="clay-input min-h-10! py-1.5! text-xs!"
                  />
                  <input
                    type="text"
                    required
                    value={form.provider || ''}
                    onChange={(e) => setForm((f) => ({ ...f, provider: e.target.value }))}
                    placeholder="Provider (e.g. NPTEL – IIT Madras) *"
                    className="clay-input min-h-10! py-1.5! text-xs!"
                  />
                </>
              )}

              {section === 'awards' && (
                <>
                  <input
                    type="text"
                    required
                    value={form.date || ''}
                    onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
                    placeholder="Date / Year"
                    className="clay-input min-h-10! py-1.5! text-xs!"
                  />
                  <input
                    type="text"
                    required
                    value={form.title || ''}
                    onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                    placeholder="Award / Fellowship Title *"
                    className="clay-input min-h-10! py-1.5! text-xs!"
                  />
                </>
              )}

              <button
                type="submit"
                className="clay-pill-purple flex min-h-10 w-full items-center justify-center gap-2 text-xs font-extrabold cursor-pointer"
              >
                {editingIndex !== null ? (
                  <>
                    <Save className="h-4 w-4" aria-hidden="true" />
                    <span>Save Changes</span>
                  </>
                ) : (
                  <>
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    <span>Add to Section</span>
                  </>
                )}
              </button>
            </form>

            {/* Existing Items in Selected Section (Edit / Remove) */}
            <div className="rounded-2xl bg-white p-5 shadow-sm lg:col-span-6">
              <h3 className="text-sm font-extrabold text-indigo-950">
                Existing Entries ({items.length})
              </h3>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Click Edit to modify or Trash to remove any entry.
              </p>

              <ul className="mt-3 max-h-80 space-y-2 overflow-y-auto pe-1" role="list">
                {items.map((item, idx) => (
                  <li
                    key={item.id || `${section}-${idx}`}
                    className="flex items-start justify-between gap-2 rounded-xl bg-[#fdf9f6] p-2.5 text-xs border border-violet-100"
                  >
                    <span className="line-clamp-2 font-medium text-indigo-950">
                      {getItemDisplayTitle(item)}
                    </span>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleStartEdit(idx)}
                        aria-label={`Edit entry ${idx + 1}`}
                        className="flex h-7 w-7 items-center justify-center rounded-full bg-violet-100 text-violet-800 hover:bg-violet-200 cursor-pointer"
                      >
                        <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteItem(idx)}
                        aria-label={`Remove entry ${idx + 1}`}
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
      </div>
    </dialog>
  );
}
