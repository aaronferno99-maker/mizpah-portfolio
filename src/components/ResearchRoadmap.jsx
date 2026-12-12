import { motion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  BookOpen,
  Briefcase,
  Compass,
  Feather,
  Mail,
  Presentation,
  Sparkles,
} from 'lucide-react';

export default function ResearchRoadmap({ data, onNavigate }) {
  const icssrCount = (data.icssrAndCreative || []).filter(
    (item) => !item.tags?.includes('Creative Publication')
  ).length;
  const pubTotal =
    (data.journalArticles?.length || 0) +
    (data.proceedingsChapters?.length || 0) +
    icssrCount;
  const paperTotal = data.papersPresented?.length || 0;
  const fdpTotal = data.fdps?.length || 0;
  const certTotal = data.certifications?.length || 0;

  // Unique Literary & Critical Inquiry Praxis Arcs (bespoke to Mizpah R's English Literature & Digital Humanities profession)
  const literaryFolios = [
    {
      motif: 'Archival & Regional Inquiry',
      epigraph: 'South Tamil Nadu • Karisal Seemai & Pearl Fishery Coast',
      title: 'Subaltern Historiography, Folklore & Cultural Memory',
      subtitle:
        'Fieldwork and doctoral close-reading across Ponneelan’s Black Soil, Joe D’Cruz’s Ocean Rimmed World, Madhaviah’s Clarinda & Oyilattam performance.',
      target: 'about',
      cta: 'Explore Research Profile',
      color: '#ff7a00',
    },
    {
      motif: 'Ecocriticism & Literary AI',
      epigraph: `${pubTotal} Published Works • ${paperTotal} Papers incl. IIT Madras`,
      title: 'Postcolonial Ecology, Posthumanism & ChatGPT-4o Metaphor Studies',
      subtitle:
        'Published by Routledge (Scopus) & UGC-CARE journals—bridging Anthropocene energy humanities, cyborg cinema, and AI-assisted poetic analysis.',
      target: 'publications',
      cta: 'Read Publications',
      color: '#8b5cf6',
    },
    {
      motif: 'Pedagogy & Civic Translation',
      epigraph: 'ELT Intelligibility • Documentary Subtitling • @mizpahrobin',
      title: 'Student-Centred Language Teaching & Digital Literary Outreach',
      subtitle:
        'Resource Person workshops on tech-integrated literature, Vithaigal election-awareness subtitling, and live UGC-NET English crash-course mentoring.',
      target: 'projects',
      cta: 'View Talks & Media',
      color: '#0ea5e9',
    },
    {
      motif: 'Scholarly Recognition',
      epigraph: `NPTEL Course Topper • ${certTotal} Certifications • ${fdpTotal} FDPs`,
      title: 'University Gold Medal, Rank 1 & Peer-Reviewed Distinctions',
      subtitle:
        'Prof. Fred Jeyaprakash Gold Medal, Dr. A. Joseph Cash Award, TN Chief Minister Research Fellowship Rank Holder & 4× UGC-NET (incl. JRF).',
      target: 'credentials',
      cta: 'Open Credentials',
      color: '#10b981',
    },
  ];

  const sectionCards = [
    {
      id: 'about',
      title: 'About & CV',
      desc: 'Research interests, degrees, UGC-NET/GATE exams & experience timeline',
      icon: Briefcase,
      gradient: 'linear-gradient(135deg, #ff7a00 0%, #ea580c 100%)',
    },
    {
      id: 'publications',
      title: `Publications (${pubTotal})`,
      desc: `Journals, Routledge Scopus chapters & ${paperTotal} searchable papers`,
      icon: BookOpen,
      gradient: 'linear-gradient(135deg, #8b5cf6 0%, #6d28d9 100%)',
    },
    {
      id: 'projects',
      title: 'Talks & Media',
      desc: 'Invited workshop talk, PhD/PG projects, Vithaigal documentary & YouTube',
      icon: Presentation,
      gradient: 'linear-gradient(135deg, #0ea5e9 0%, #2563eb 100%)',
    },
    {
      id: 'blog',
      title: 'Blog & Essays',
      desc: 'Literary journal, radial photo arc, YouTube, Instagram & live uploads',
      icon: Feather,
      gradient: 'linear-gradient(135deg, #d97706 0%, #9a3412 100%)',
    },
    {
      id: 'credentials',
      title: 'Credentials & Awards',
      desc: `${certTotal} NPTEL/Coursera certs, ${fdpTotal} FDPs, workshops & university awards`,
      icon: Award,
      gradient: 'linear-gradient(135deg, #ec4899 0%, #be185d 100%)',
    },
    {
      id: 'contact',
      title: 'Contact & Referees',
      desc: '4 academic referees, direct email/phone & inquiry draft builder',
      icon: Mail,
      gradient: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
    },
  ];

  return (
    <section
      id="research-roadmap"
      tabIndex={-1}
      className="border-t py-14 sm:py-20"
      style={{ borderColor: 'var(--border-subtle)' }}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-12">
        {/* Bespoke Literary & Critical Inquiry Praxis Path */}
        <div
          className="glass-card rounded-3xl p-6 sm:p-8"
          style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p
                className="flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-widest"
                style={{ color: 'var(--accent-strong)' }}
              >
                <Compass className="h-4 w-4" aria-hidden="true" />
                <span>Critical Inquiry &amp; Literary Praxis</span>
              </p>
              <h2 className="fluid-section-title mt-1.5 font-extrabold tracking-tight">
                Literary Scholarship &amp; Pedagogical Compass
              </h2>
              <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
                Select any thematic pillar or top navigation tab to open its dedicated portfolio
                page.
              </p>
            </div>
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold"
              style={{
                backgroundColor: 'var(--accent-soft)',
                color: 'var(--accent-strong)',
                border: '1px solid var(--accent-border)',
              }}
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              English Studies &amp; Digital Humanities
            </span>
          </div>

          <ol
            className="relative space-y-4 border-s-2 ps-6"
            style={{ borderColor: 'var(--accent-border)' }}
            role="list"
          >
            {literaryFolios.map((folio, idx) => (
              <motion.li
                key={folio.motif}
                initial={{ opacity: 0, x: -16 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.38, delay: idx * 0.08 }}
                whileHover={{ x: 4 }}
                className="relative flex flex-col justify-between gap-4 rounded-2xl p-4 sm:flex-row sm:items-center sm:p-5"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <motion.span
                  aria-hidden="true"
                  animate={{ scale: [1, 1.18, 1] }}
                  transition={{ duration: 2.4, repeat: Infinity, delay: idx * 0.28 }}
                  className="absolute -start-[33px] top-6 h-4 w-4 rounded-full border-2"
                  style={{
                    backgroundColor: folio.color,
                    borderColor: 'var(--bg-canvas)',
                    boxShadow: `0 0 12px ${folio.color}`,
                  }}
                />

                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className="inline-flex items-center gap-1 rounded-full px-3 py-0.5 font-mono text-[11px] font-extrabold text-white"
                      style={{ backgroundColor: folio.color }}
                    >
                      <Feather className="h-3 w-3" aria-hidden="true" />
                      {folio.motif}
                    </span>
                    <span className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
                      {folio.epigraph}
                    </span>
                  </div>
                  <h3 className="text-base font-bold">{folio.title}</h3>
                  <p className="text-xs sm:text-sm" style={{ color: 'var(--text-secondary)' }}>
                    {folio.subtitle}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onNavigate(folio.target)}
                  className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-full px-5 py-2 text-xs font-extrabold text-white transition-transform hover:scale-[1.03] cursor-pointer"
                  style={{
                    backgroundColor: '#ff7a00',
                    boxShadow: '0 6px 18px rgb(255 122 0 / 0.28)',
                  }}
                >
                  <span>{folio.cta}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </motion.li>
            ))}
          </ol>
        </div>

        {/* Dedicated Section Launcher Cards */}
        <div>
          <h3 className="mb-4 text-lg font-bold">Explore Dedicated Portfolio Sections</h3>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {sectionCards.map((card) => {
              const Icon = card.icon;
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => onNavigate(card.id)}
                  className="glass-card flex flex-col items-start justify-between rounded-2xl p-5 text-start transition-transform hover:-translate-y-1 cursor-pointer"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <span className="glossy-squircle h-10 w-10" style={{ background: card.gradient }}>
                    <Icon className="h-5 w-5 text-white" aria-hidden="true" />
                  </span>
                  <div className="mt-4">
                    <p className="text-sm font-extrabold" style={{ color: 'var(--text-primary)' }}>
                      {card.title} →
                    </p>
                    <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                      {card.desc}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
