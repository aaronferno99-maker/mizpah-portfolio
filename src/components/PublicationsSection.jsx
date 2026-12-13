import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { BookMarked, Edit3, ExternalLink, FileText, Mic, Search } from 'lucide-react';
import {
  icssrAndCreative as defaultIcssr,
  journalArticles as defaultJournals,
  papersPresented as defaultPapers,
  proceedingsChapters as defaultProceedings,
} from '../data/cvData';
import { safeUrl } from '../utils/imageUpload';

const PUB_TABS = [
  { id: 'journals', label: 'Journal Articles (7)' },
  { id: 'proceedings', label: 'Proceedings & Chapters (9)' },
  { id: 'icssr', label: 'ICSSR & Creative (3)' },
  { id: 'papers', label: 'Papers Presented (22)' },
];

const YEARS = ['All', '2026', '2025', '2024', '2023', '2022', '2021'];
const SCOPES = ['All', 'International', 'National'];

function PublicationCard({ item }) {
  const isIndexed = item.tags.includes('SCOPUS') || item.tags.includes('UGC-CARE');
  return (
    <article
      className="glass-card relative overflow-hidden rounded-2xl p-5 transition-colors"
      style={{
        backgroundColor: 'var(--bg-surface)',
        border: isIndexed ? '1px solid var(--accent-border)' : '1px solid var(--border-subtle)',
      }}
    >
      {isIndexed && (
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-0.5"
          style={{ background: 'linear-gradient(90deg, #2f74dc, #a9d0ff)' }}
        />
      )}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span
          className="font-mono text-xs font-bold"
          style={{ color: 'var(--accent-strong)' }}
        >
          {item.year}
        </span>
        <div className="flex flex-wrap gap-1.5">
          {item.tags.map((tag) => (
            <span
              key={tag}
              className="rounded-full px-2.5 py-0.5 text-xs font-semibold"
              style={{
                backgroundColor:
                  tag === 'SCOPUS' || tag === 'UGC-CARE'
                    ? 'var(--accent-soft)'
                    : 'var(--bg-elevated)',
                color:
                  tag === 'SCOPUS' || tag === 'UGC-CARE'
                    ? 'var(--accent-strong)'
                    : 'var(--text-secondary)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              {tag}
            </span>
          ))}
        </div>
      </div>

      <h3 className="mt-2.5 text-base font-bold leading-snug">{item.title}</h3>
      <p className="mt-1.5 text-sm" style={{ color: 'var(--text-secondary)' }}>
        <span className="font-semibold">{item.authors}.</span> {item.venue}
      </p>

      {item.doi && (
        <a
          href={safeUrl(item.doi)}
          target="_blank"
          rel="noopener noreferrer"
          className="break-anywhere mt-3 inline-flex items-center gap-1.5 font-mono text-xs font-semibold underline decoration-dotted underline-offset-4"
          style={{ color: 'var(--accent-strong)' }}
        >
          <span>{item.doiLabel}</span>
          <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        </a>
      )}
    </article>
  );
}

export default function PublicationsSection({ data, onEditSection }) {
  const journalArticles = data?.journalArticles || defaultJournals;
  const proceedingsChapters = data?.proceedingsChapters || defaultProceedings;
  const icssrAndCreative = data?.icssrAndCreative || defaultIcssr;
  const papersPresented = data?.papersPresented || defaultPapers;

  const PUB_TABS = useMemo(
    () => [
      { id: 'journals', label: `Journal Articles (${journalArticles.length})` },
      { id: 'proceedings', label: `Proceedings & Chapters (${proceedingsChapters.length})` },
      { id: 'icssr', label: `ICSSR & Creative (${icssrAndCreative.length})` },
      { id: 'papers', label: `Papers Presented (${papersPresented.length})` },
    ],
    [
      icssrAndCreative.length,
      journalArticles.length,
      papersPresented.length,
      proceedingsChapters.length,
    ]
  );

  const [activeTab, setActiveTab] = useState('journals');
  const [paperSearch, setPaperSearch] = useState('');
  const [selectedYear, setSelectedYear] = useState('All');
  const [selectedScope, setSelectedScope] = useState('All');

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

  // Support browser Find-in-Page (`beforematch`) for hidden="until-found" panels
  useEffect(() => {
    const cleanups = PUB_TABS.map(({ id }) => {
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
    if (key === 'ArrowRight') nextIndex = (index + 1) % PUB_TABS.length;
    else if (key === 'ArrowLeft') nextIndex = (index - 1 + PUB_TABS.length) % PUB_TABS.length;
    else if (key === 'Home') nextIndex = 0;
    else if (key === 'End') nextIndex = PUB_TABS.length - 1;

    if (nextIndex !== null) {
      event.preventDefault();
      selectTab(PUB_TABS[nextIndex].id, true);
    }
  };

  const filteredPapers = useMemo(() => {
    const q = paperSearch.trim().toLowerCase();
    return papersPresented.filter((paper) => {
      if (selectedYear !== 'All' && paper.year !== selectedYear) return false;
      if (selectedScope !== 'All' && paper.scope !== selectedScope) return false;
      if (
        q &&
        !paper.title.toLowerCase().includes(q) &&
        !paper.forum.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [paperSearch, papersPresented, selectedYear, selectedScope]);

  return (
    <section
      id="publications"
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
          className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"
        >
          <div className="max-w-2xl">
            <p
              className="font-mono text-xs font-bold uppercase tracking-widest"
              style={{ color: 'var(--accent-strong)' }}
            >
              Scholarly Output
            </p>
            <h2 className="fluid-section-title mt-2 font-extrabold tracking-tight">
              Publications &amp; Conference Papers
            </h2>
            <p className="prose-pretty mt-2 text-sm sm:text-base" style={{ color: 'var(--text-secondary)' }}>
              {journalArticles.length + proceedingsChapters.length + icssrAndCreative.length} works
              across peer-reviewed journals, Routledge (Scopus), UGC-CARE, and ICSSR Emerald
              volumes, plus {papersPresented.length} conference presentations including IIT Madras
              &amp; ELTAI.
            </p>
          </div>
          {onEditSection && (
            <button
              type="button"
              onClick={() =>
                onEditSection(
                  activeTab === 'papers'
                    ? 'papersPresented'
                    : activeTab === 'proceedings'
                    ? 'proceedingsChapters'
                    : 'journalArticles'
                )
              }
              className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full px-4 py-2 text-xs font-bold cursor-pointer"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                border: '1px solid var(--accent-border)',
                color: 'var(--accent-strong)',
              }}
            >
              <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Edit Publications</span>
            </button>
          )}
        </motion.div>

        {/* Single-row scrollable accessible tablist */}
        <div
          role="tablist"
          aria-label="Publication categories"
          className="tablist-scroller mb-8"
        >
          {PUB_TABS.map((tab, idx) => {
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                ref={(el) => {
                  tabRefs.current[tab.id] = el;
                }}
                type="button"
                role="tab"
                id={`pub-tab-${tab.id}`}
                aria-selected={selected}
                tabIndex={selected ? 0 : -1}
                onClick={() => selectTab(tab.id)}
                onKeyDown={(e) => handleTabKeyDown(e, idx)}
                className="tab-button"
              >
                {tab.id === 'papers' ? (
                  <Mic className="h-4 w-4" aria-hidden="true" />
                ) : tab.id === 'journals' ? (
                  <FileText className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <BookMarked className="h-4 w-4" aria-hidden="true" />
                )}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Panels grid cell overlap avoided via single active wrapper + hidden="until-found" */}
        <div>
          {/* Panel 1: Journal Articles */}
          <div
            ref={(el) => {
              panelRefs.current.journals = el;
            }}
            role="tabpanel"
            aria-labelledby="pub-tab-journals"
            hidden={activeTab !== 'journals' ? 'until-found' : undefined}
          >
            <div className="grid gap-4 md:grid-cols-2">
              {journalArticles.map((item) => (
                <PublicationCard key={item.id} item={item} />
              ))}
            </div>
          </div>

          {/* Panel 2: Proceedings & Book Chapters */}
          <div
            ref={(el) => {
              panelRefs.current.proceedings = el;
            }}
            role="tabpanel"
            aria-labelledby="pub-tab-proceedings"
            hidden={activeTab !== 'proceedings' ? 'until-found' : undefined}
          >
            <div className="grid gap-4 md:grid-cols-2">
              {proceedingsChapters.map((item) => (
                <PublicationCard key={item.id} item={item} />
              ))}
            </div>
          </div>

          {/* Panel 3: ICSSR & Creative */}
          <div
            ref={(el) => {
              panelRefs.current.icssr = el;
            }}
            role="tabpanel"
            aria-labelledby="pub-tab-icssr"
            hidden={activeTab !== 'icssr' ? 'until-found' : undefined}
          >
            <div className="grid gap-4 md:grid-cols-2">
              {icssrAndCreative.map((item) => (
                <PublicationCard key={item.id} item={item} />
              ))}
            </div>
          </div>

          {/* Panel 4: Papers Presented (22) with Search & Filters */}
          <div
            ref={(el) => {
              panelRefs.current.papers = el;
            }}
            role="tabpanel"
            aria-labelledby="pub-tab-papers"
            hidden={activeTab !== 'papers' ? 'until-found' : undefined}
          >
            <search
              className="mb-6 rounded-2xl p-4 sm:p-5"
              style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <div className="grid gap-4 md:grid-cols-12 md:items-end">
                <div className="md:col-span-6">
                  <label
                    htmlFor="paper-search-input"
                    className="mb-1.5 block text-xs font-semibold uppercase tracking-wider"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Search 22 Presented Papers
                  </label>
                  <div className="relative">
                    <Search
                      className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2"
                      style={{ color: 'var(--text-muted)' }}
                      aria-hidden="true"
                    />
                    <input
                      id="paper-search-input"
                      type="search"
                      value={paperSearch}
                      onChange={(e) => setPaperSearch(e.target.value)}
                      placeholder="Filter by title, author, institution (e.g. IIT Madras, Ponneelan)..."
                      className="field-control ps-10!"
                    />
                  </div>
                </div>

                <div className="md:col-span-3">
                  <label
                    htmlFor="paper-year-filter"
                    className="mb-1.5 block text-xs font-semibold uppercase tracking-wider"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Year
                  </label>
                  <select
                    id="paper-year-filter"
                    value={selectedYear}
                    onChange={(e) => setSelectedYear(e.target.value)}
                    className="field-control"
                  >
                    {YEARS.map((y) => (
                      <option key={y} value={y}>
                        {y === 'All' ? 'All Years (2021–2026)' : y}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="md:col-span-3">
                  <label
                    htmlFor="paper-scope-filter"
                    className="mb-1.5 block text-xs font-semibold uppercase tracking-wider"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Forum Scope
                  </label>
                  <select
                    id="paper-scope-filter"
                    value={selectedScope}
                    onChange={(e) => setSelectedScope(e.target.value)}
                    className="field-control"
                  >
                    {SCOPES.map((s) => (
                      <option key={s} value={s}>
                        {s === 'All' ? 'All Forums (22)' : `${s} Only`}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <p className="mt-3 text-xs font-medium" style={{ color: 'var(--text-muted)' }} aria-live="polite">
                Showing {filteredPapers.length} of {papersPresented.length} conference papers
              </p>
            </search>

            <ol className="grid gap-4 md:grid-cols-2" role="list">
              {filteredPapers.map((paper) => (
                <li
                  key={paper.num}
                  className="glass-card rounded-2xl p-5"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className="font-mono text-xs font-bold"
                      style={{ color: 'var(--accent-cyan)' }}
                    >
                      #{paper.num} • {paper.year}
                    </span>
                    <span
                      className="rounded-full px-2.5 py-0.5 text-xs font-semibold"
                      style={{
                        backgroundColor:
                          paper.scope === 'International'
                            ? 'var(--accent-soft)'
                            : 'var(--bg-elevated)',
                        color:
                          paper.scope === 'International'
                            ? 'var(--accent-strong)'
                            : 'var(--text-secondary)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      {paper.scope}
                    </span>
                  </div>
                  <h3 className="mt-2.5 text-base font-bold leading-snug">{paper.title}</h3>
                  <p className="mt-1.5 text-sm" style={{ color: 'var(--text-secondary)' }}>
                    {paper.forum}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
