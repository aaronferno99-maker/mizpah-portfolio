import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Award,
  BadgeCheck,
  BookOpenCheck,
  Calendar,
  Edit3,
  ExternalLink,
  Film,
  Layers,
  Presentation,
  Search,
  Sparkles,
  Trophy,
  Users,
  Video,
} from 'lucide-react';
import {
  awards as defaultAwards,
  certifications as defaultCerts,
  conferencesAttended as defaultConfs,
  extraHonors as defaultExtraHonors,
  fdps as defaultFdps,
  positionsAndMemberships as defaultPositions,
  seminarsAttended as defaultSeminars,
  talksAndProjects as defaultTalks,
  workshops as defaultWorkshops,
} from '../data/cvData';
import { safeUrl } from '../utils/imageUpload';

export default function ProjectsAndCredentialsSection({
  data,
  mode = 'all',
  onEditSection,
}) {
  const awards = data?.awards || defaultAwards;
  const certifications = data?.certifications || defaultCerts;
  const conferencesAttended = data?.conferencesAttended || defaultConfs;
  const extraHonors = data?.extraHonors || defaultExtraHonors;
  const fdps = data?.fdps || defaultFdps;
  const positionsAndMemberships = data?.positionsAndMemberships || defaultPositions;
  const seminarsAttended = data?.seminarsAttended || defaultSeminars;
  const talksAndProjects = data?.talksAndProjects || defaultTalks;
  const workshops = data?.workshops || defaultWorkshops;

  const CRED_TABS = useMemo(
    () => [
      { id: 'certs', label: `Certifications (${certifications.length})` },
      { id: 'fdps', label: `FDPs (${fdps.length})` },
      { id: 'workshops', label: `Workshops (${workshops.length})` },
      {
        id: 'events',
        label: `Conferences & Seminars (${conferencesAttended.length + seminarsAttended.length})`,
      },
      {
        id: 'awards',
        label: `Awards & Positions (${awards.length + extraHonors.length + positionsAndMemberships.length})`,
      },
    ],
    [
      awards.length,
      certifications.length,
      conferencesAttended.length,
      extraHonors.length,
      fdps.length,
      positionsAndMemberships.length,
      seminarsAttended.length,
      workshops.length,
    ]
  );

  const [activeTab, setActiveTab] = useState('certs');
  const [query, setQuery] = useState('');
  const tabRefs = useRef({});
  const panelRefs = useRef({});

  const selectTab = (tabId, focusTab = false) => {
    setActiveTab(tabId);
    const btn = tabRefs.current[tabId];
    if (btn) {
      btn.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      if (focusTab) btn.focus();
    }
  };

  useEffect(() => {
    const cleanups = CRED_TABS.map(({ id }) => {
      const panel = panelRefs.current[id];
      if (!panel) return null;
      const onBeforeMatch = () => setActiveTab(id);
      panel.addEventListener('beforematch', onBeforeMatch);
      return () => panel.removeEventListener('beforematch', onBeforeMatch);
    });
    return () => cleanups.forEach((fn) => fn && fn());
  }, []);

  const handleTabKeyDown = (event, index) => {
    const { key } = event;
    let nextIndex = null;
    if (key === 'ArrowRight') nextIndex = (index + 1) % CRED_TABS.length;
    else if (key === 'ArrowLeft') nextIndex = (index - 1 + CRED_TABS.length) % CRED_TABS.length;
    else if (key === 'Home') nextIndex = 0;
    else if (key === 'End') nextIndex = CRED_TABS.length - 1;

    if (nextIndex !== null) {
      event.preventDefault();
      selectTab(CRED_TABS[nextIndex].id, true);
    }
  };

  const q = query.trim().toLowerCase();

  const filteredCerts = useMemo(
    () =>
      certifications.filter(
        (c) =>
          !q ||
          c.course.toLowerCase().includes(q) ||
          c.provider.toLowerCase().includes(q) ||
          c.year.includes(q)
      ),
    [certifications, q]
  );

  const filteredFdps = useMemo(
    () => fdps.filter((item) => !q || item.toLowerCase().includes(q)),
    [fdps, q]
  );

  const filteredWorkshops = useMemo(
    () => workshops.filter((item) => !q || item.toLowerCase().includes(q)),
    [q, workshops]
  );

  const filteredConferences = useMemo(
    () => conferencesAttended.filter((item) => !q || item.toLowerCase().includes(q)),
    [conferencesAttended, q]
  );

  const filteredSeminars = useMemo(
    () => seminarsAttended.filter((item) => !q || item.toLowerCase().includes(q)),
    [q, seminarsAttended]
  );

  return (
    <>
      {/* Invited Talk, Projects & Academic Digital Content */}
      {(mode === 'all' || mode === 'projects') && (
      <section
        id="projects"
        tabIndex={-1}
        className="border-t py-16 sm:py-24"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.4 }}
            className="mb-10 flex flex-wrap items-end justify-between gap-4"
          >
            <div className="max-w-2xl">
              <p
                className="font-mono text-xs font-bold uppercase tracking-widest"
                style={{ color: 'var(--accent-strong)' }}
              >
                Projects, Talks &amp; Outreach
              </p>
              <h2 className="fluid-section-title mt-2 font-extrabold tracking-tight">
                Invited Talk, Research Projects &amp; Digital Teaching
              </h2>
            </div>
            {onEditSection && (
              <button
                type="button"
                onClick={() => onEditSection('talksAndProjects')}
                className="inline-flex min-h-10 items-center gap-2 rounded-full px-4 py-2 text-xs font-bold cursor-pointer"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  border: '1px solid var(--accent-border)',
                  color: 'var(--accent-strong)',
                }}
              >
                <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Edit Talks &amp; Projects</span>
              </button>
            )}
          </motion.div>

          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {talksAndProjects.map((item, idx) => {
              const badgeGradients = [
                'linear-gradient(135deg, #4b90ec 0%, #1f5fca 100%)',
                'linear-gradient(135deg, #8b5cf6 0%, #6d28d9 100%)',
                'linear-gradient(135deg, #0ea5e9 0%, #2563eb 100%)',
                'linear-gradient(135deg, #ec4899 0%, #be185d 100%)',
                'linear-gradient(135deg, #ef4444 0%, #f97316 100%)',
              ];
              return (
                <motion.article
                  key={item.title}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.35, delay: idx * 0.04 }}
                  whileHover={{ y: -4 }}
                  className={`glass-card relative flex flex-col justify-between overflow-hidden rounded-3xl p-6 ${
                    idx === 4 ? 'md:col-span-2 lg:col-span-2' : ''
                  }`}
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="glossy-squircle h-9 w-9"
                          style={{ background: badgeGradients[idx % badgeGradients.length] }}
                        >
                          {item.type === 'Documentary' ? (
                            <Film className="h-4 w-4 text-white" aria-hidden="true" />
                          ) : item.type === 'Academic Digital Content' ? (
                            <Video className="h-4 w-4 text-white" aria-hidden="true" />
                          ) : item.type === 'Invited Talk' ? (
                            <Presentation className="h-4 w-4 text-white" aria-hidden="true" />
                          ) : (
                            <Layers className="h-4 w-4 text-white" aria-hidden="true" />
                          )}
                        </span>
                        <span
                          className="rounded-full px-3 py-1 text-xs font-bold"
                          style={{
                            backgroundColor: 'var(--accent-soft)',
                            color: 'var(--accent-strong)',
                            border: '1px solid var(--accent-border)',
                          }}
                        >
                          {item.type}
                        </span>
                      </div>
                      <span
                        className="inline-flex items-center gap-1 font-mono text-xs"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                        {item.date}
                      </span>
                    </div>

                    <h3 className="mt-4 text-lg font-bold leading-snug">{item.title}</h3>
                    <p className="mt-1 text-sm font-semibold" style={{ color: 'var(--accent-cyan)' }}>
                      {item.institution}
                    </p>
                    <p className="mt-3 text-sm" style={{ color: 'var(--text-secondary)' }}>
                      {item.description}
                    </p>
                  </div>

                  {item.link && (
                    <div className="mt-5 pt-2">
                      <a
                        href={safeUrl(item.link)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-10 items-center gap-2 rounded-full px-5 py-2 text-xs font-bold text-white no-underline transition-transform hover:scale-[1.03]"
                        style={{
                          backgroundColor: '#2f74dc',
                          boxShadow: '0 6px 18px rgb(47 116 220 / 0.28)',
                        }}
                      >
                        <span>{item.linkLabel}</span>
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    </div>
                  )}
                </motion.article>
              );
            })}
          </div>
        </div>
      </section>
      )}

      {/* Credentials, Training, Conferences & Awards Archive */}
      {(mode === 'all' || mode === 'credentials') && (
      <section
        id="credentials"
        tabIndex={-1}
        className="border-t py-16 sm:py-24"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.4 }}
            className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between"
          >
            <div className="max-w-2xl">
              <p
                className="font-mono text-xs font-bold uppercase tracking-widest"
                style={{ color: 'var(--accent-strong)' }}
              >
                Continuous Academic Development
              </p>
              <h2 className="fluid-section-title mt-2 font-extrabold tracking-tight">
                Certifications, FDPs, Awards &amp; Memberships
              </h2>
              <p className="prose-pretty mt-2 text-sm sm:text-base" style={{ color: 'var(--text-secondary)' }}>
                {certifications.length} online certifications (incl. NPTEL IIT Course Topper),{' '}
                {fdps.length} FDPs, {workshops.length} workshops,{' '}
                {conferencesAttended.length + seminarsAttended.length} attended conferences &amp;
                webinars, and university-level academic honours.
              </p>
              {onEditSection && (
                <button
                  type="button"
                  onClick={() =>
                    onEditSection(
                      activeTab === 'fdps'
                        ? 'fdps'
                        : activeTab === 'workshops'
                        ? 'workshops'
                        : activeTab === 'awards'
                        ? 'awards'
                        : 'certifications'
                    )
                  }
                  className="mt-3 inline-flex min-h-10 items-center gap-2 rounded-full px-4 py-2 text-xs font-bold cursor-pointer"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    border: '1px solid var(--accent-border)',
                    color: 'var(--accent-strong)',
                  }}
                >
                  <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Edit Credentials</span>
                </button>
              )}
            </div>

            <search className="w-full lg:max-w-sm">
              <label
                htmlFor="cred-search-input"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider"
                style={{ color: 'var(--text-muted)' }}
              >
                Filter Credentials Archive
              </label>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2"
                  style={{ color: 'var(--text-muted)' }}
                  aria-hidden="true"
                />
                <input
                  id="cred-search-input"
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search NPTEL, AI, ELTAI, Folklore..."
                  className="field-control ps-10!"
                />
              </div>
            </search>
          </motion.div>

          {/* Single-row scrollable accessible tablist */}
          <div
            role="tablist"
            aria-label="Credentials and academic training categories"
            className="tablist-scroller mb-8"
          >
            {CRED_TABS.map((tab, idx) => {
              const selected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  ref={(el) => {
                    tabRefs.current[tab.id] = el;
                  }}
                  type="button"
                  role="tab"
                  id={`cred-tab-${tab.id}`}
                  aria-selected={selected}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => selectTab(tab.id)}
                  onKeyDown={(e) => handleTabKeyDown(e, idx)}
                  className="tab-button"
                >
                  {tab.id === 'awards' ? (
                    <Trophy className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <BadgeCheck className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Panel 1: Online Courses & Certifications */}
          <div
            ref={(el) => {
              panelRefs.current.certs = el;
            }}
            role="tabpanel"
            aria-labelledby="cred-tab-certs"
            hidden={activeTab !== 'certs' ? 'until-found' : undefined}
          >
            <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              {filteredCerts.map((cert) => (
                <article
                  key={`${cert.year}-${cert.course}`}
                  className="glass-card rounded-2xl p-4"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    border: cert.badge
                      ? '1px solid var(--accent-border)'
                      : '1px solid var(--border-subtle)',
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="font-mono text-xs font-bold"
                      style={{ color: 'var(--accent-cyan)' }}
                    >
                      {cert.year}
                    </span>
                    {cert.badge && (
                      <span
                        className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold"
                        style={{
                          backgroundColor: 'var(--accent-soft)',
                          color: 'var(--accent-strong)',
                        }}
                      >
                        <Sparkles className="h-3 w-3" aria-hidden="true" />
                        Course {cert.badge}
                      </span>
                    )}
                  </div>
                  <h3 className="mt-2 text-sm font-bold leading-snug">{cert.course}</h3>
                  <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                    {cert.provider}
                  </p>
                </article>
              ))}
            </div>
          </div>

          {/* Panel 2: Faculty Development Programmes */}
          <div
            ref={(el) => {
              panelRefs.current.fdps = el;
            }}
            role="tabpanel"
            aria-labelledby="cred-tab-fdps"
            hidden={activeTab !== 'fdps' ? 'until-found' : undefined}
          >
            <ol className="grid gap-3.5 md:grid-cols-2" role="list">
              {filteredFdps.map((item, idx) => (
                <li
                  key={item}
                  className="glass-card flex gap-3.5 rounded-2xl p-4 text-sm"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <span
                    className="font-mono text-xs font-bold"
                    style={{ color: 'var(--accent-cyan)' }}
                  >
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <span style={{ color: 'var(--text-secondary)' }}>{item}</span>
                </li>
              ))}
            </ol>
          </div>

          {/* Panel 3: Workshops & Training */}
          <div
            ref={(el) => {
              panelRefs.current.workshops = el;
            }}
            role="tabpanel"
            aria-labelledby="cred-tab-workshops"
            hidden={activeTab !== 'workshops' ? 'until-found' : undefined}
          >
            <ol className="grid gap-3.5 md:grid-cols-2" role="list">
              {filteredWorkshops.map((item, idx) => (
                <li
                  key={item}
                  className="glass-card flex gap-3.5 rounded-2xl p-4 text-sm"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <span
                    className="font-mono text-xs font-bold"
                    style={{ color: 'var(--accent-cyan)' }}
                  >
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <span style={{ color: 'var(--text-secondary)' }}>{item}</span>
                </li>
              ))}
            </ol>
          </div>

          {/* Panel 4: Conferences & Seminars Attended */}
          <div
            ref={(el) => {
              panelRefs.current.events = el;
            }}
            role="tabpanel"
            aria-labelledby="cred-tab-events"
            hidden={activeTab !== 'events' ? 'until-found' : undefined}
          >
            <div className="space-y-8">
              <div>
                <h3 className="mb-4 flex items-center gap-2 text-lg font-bold">
                  <BookOpenCheck className="h-5 w-5" style={{ color: 'var(--accent-strong)' }} aria-hidden="true" />
                  <span>Conferences Attended ({filteredConferences.length})</span>
                </h3>
                <ol className="grid gap-3.5 md:grid-cols-2" role="list">
                  {filteredConferences.map((item, idx) => (
                    <li
                      key={item}
                      className="glass-card flex gap-3.5 rounded-2xl p-4 text-sm"
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      <span
                        className="font-mono text-xs font-bold"
                        style={{ color: 'var(--accent-cyan)' }}
                      >
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span style={{ color: 'var(--text-secondary)' }}>{item}</span>
                    </li>
                  ))}
                </ol>
              </div>

              <div>
                <h3 className="mb-4 text-lg font-bold">
                  Seminars, Webinars &amp; Lectures Attended ({filteredSeminars.length})
                </h3>
                <ol className="grid gap-3.5 md:grid-cols-2" role="list">
                  {filteredSeminars.map((item, idx) => (
                    <li
                      key={item}
                      className="glass-card flex gap-3.5 rounded-2xl p-4 text-sm"
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      <span
                        className="font-mono text-xs font-bold"
                        style={{ color: 'var(--accent-cyan)' }}
                      >
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span style={{ color: 'var(--text-secondary)' }}>{item}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </div>

          {/* Panel 5: Awards, Honours & Positions Held */}
          <div
            ref={(el) => {
              panelRefs.current.awards = el;
            }}
            role="tabpanel"
            aria-labelledby="cred-tab-awards"
            hidden={activeTab !== 'awards' ? 'until-found' : undefined}
          >
            <div className="grid gap-8 lg:grid-cols-12">
              <div className="space-y-6 lg:col-span-7">
                <div>
                  <h3 className="mb-4 flex items-center gap-2 text-lg font-bold">
                    <Award className="h-5 w-5" style={{ color: 'var(--accent-strong)' }} aria-hidden="true" />
                    <span>Awards &amp; Fellowships</span>
                  </h3>
                  <ol className="space-y-3" role="list">
                    {awards.map((aw) => (
                      <li
                        key={aw.title}
                        className="glass-card flex flex-col gap-1 rounded-2xl p-4 sm:flex-row sm:items-baseline sm:gap-4"
                        style={{
                          backgroundColor: 'var(--bg-surface)',
                          border: '1px solid var(--border-subtle)',
                        }}
                      >
                        <span
                          className="shrink-0 font-mono text-xs font-bold"
                          style={{ color: 'var(--accent-cyan)' }}
                        >
                          {aw.date}
                        </span>
                        <span className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                          {aw.title}
                        </span>
                      </li>
                    ))}
                  </ol>
                </div>

                <div
                  className="rounded-2xl p-5"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <h3 className="text-base font-bold">Additional Honours &amp; Co-curricular Distinctions</h3>
                  <ul className="mt-3 list-disc space-y-2 ps-5 text-sm" style={{ color: 'var(--text-secondary)' }}>
                    {extraHonors.map((h) => (
                      <li key={h}>{h}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="lg:col-span-5">
                <h3 className="mb-4 flex items-center gap-2 text-lg font-bold">
                  <Users className="h-5 w-5" style={{ color: 'var(--accent-cyan)' }} aria-hidden="true" />
                  <span>Positions Held &amp; Memberships</span>
                </h3>
                <ul className="space-y-3" role="list">
                  {positionsAndMemberships.map((pos) => (
                    <li
                      key={pos}
                      className="glass-card rounded-2xl p-4 text-sm"
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        border: '1px solid var(--border-subtle)',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      {pos}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>
      )}
    </>
  );
}
