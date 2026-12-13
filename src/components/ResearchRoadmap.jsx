import { motion } from 'framer-motion';
import { ArrowRight, Award, BookOpen, Briefcase, Feather, Mail, Presentation } from 'lucide-react';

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
      color: '#7fa6f2',
    },
    {
      motif: 'Ecocriticism & Literary AI',
      epigraph: `${pubTotal} Published Works • ${paperTotal} Papers incl. IIT Madras`,
      title: 'Postcolonial Ecology, Posthumanism & ChatGPT-4o Metaphor Studies',
      subtitle:
        'Published by Routledge (Scopus) & UGC-CARE journals—bridging Anthropocene energy humanities, cyborg cinema, and AI-assisted poetic analysis.',
      target: 'publications',
      cta: 'Read Publications',
      color: '#a9c3f7',
    },
    {
      motif: 'Pedagogy & Civic Translation',
      epigraph: 'ELT Intelligibility • Documentary Subtitling • @mizpahrobin',
      title: 'Student-Centred Language Teaching & Digital Literary Outreach',
      subtitle:
        'Resource Person workshops on tech-integrated literature, Vithaigal election-awareness subtitling, and live UGC-NET English crash-course mentoring.',
      target: 'projects',
      cta: 'View Talks & Media',
      color: '#8fd3ff',
    },
    {
      motif: 'Scholarly Recognition',
      epigraph: `NPTEL Course Topper • ${certTotal} Certifications • ${fdpTotal} FDPs`,
      title: 'University Gold Medal, Rank 1 & Peer-Reviewed Distinctions',
      subtitle:
        'Prof. Fred Jeyaprakash Gold Medal, Dr. A. Joseph Cash Award, TN Chief Minister Research Fellowship Rank Holder & 4× UGC-NET (incl. JRF).',
      target: 'credentials',
      cta: 'Open Credentials',
      color: '#e3c16f',
    },
  ];

  const sectionCards = [
    {
      id: 'about',
      title: 'About & CV',
      desc: 'Research interests, degrees, UGC-NET/GATE exams & experience timeline',
      icon: Briefcase,
      gradient: 'linear-gradient(135deg, #7fa6f2 0%, #2f62d6 100%)',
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
      gradient: 'linear-gradient(135deg, #8aa1d6 0%, #34467e 100%)',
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
    <section id="research-roadmap" tabIndex={-1} className="py-20 sm:py-28">
      <div className="mx-auto max-w-7xl space-y-20 px-4 sm:px-6 lg:px-8">
        <div>
          <p className="eyebrow">Core research</p>
          <h2 className="fluid-section-title mt-4 max-w-3xl">
            Literary scholarship &amp; <em style={{ color: 'var(--accent-strong)' }}>pedagogical compass</em>
          </h2>
        </div>

        <ol className="space-y-24 sm:space-y-32" role="list">
          {literaryFolios.map((folio, idx) => (
            <li key={folio.motif} className="grid items-center gap-10 lg:grid-cols-12 lg:gap-14">
              <motion.div
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                className={`lg:col-span-6 ${idx % 2 ? 'lg:order-2' : ''}`}
              >
                <p className="font-mono text-[0.68rem] uppercase tracking-[0.2em]" style={{ color: 'var(--text-muted)' }}>
                  {String(idx + 1).padStart(2, '0')} · {folio.motif}
                </p>
                <h3 className="mt-4 font-serif text-[2rem] leading-[1.02] sm:text-5xl">{folio.title}</h3>
                <p className="mt-4 font-serif text-lg italic" style={{ color: 'var(--accent-strong)' }}>
                  {folio.epigraph}
                </p>
                <p className="mt-6 font-mono text-[0.62rem] uppercase tracking-[0.22em]" style={{ color: 'var(--text-muted)' }}>
                  The work
                </p>
                <p className="mt-2 max-w-xl text-sm leading-relaxed sm:text-base" style={{ color: 'var(--text-secondary)' }}>
                  {folio.subtitle}
                </p>
                <button type="button" onClick={() => onNavigate(folio.target)} className="pill-cta mt-8">
                  <span className="pill-cta-icon">
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span>{folio.cta}</span>
                </button>
              </motion.div>

              <motion.div
                aria-hidden="true"
                initial={{ opacity: 0, y: 50, rotateX: 12 }}
                whileInView={{ opacity: 1, y: 0, rotateX: 0 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                className={`folio-visual lg:col-span-6 ${idx % 2 ? 'lg:order-1' : ''}`}
                style={{ '--folio': folio.color }}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[0.6rem] uppercase tracking-[0.2em] opacity-60">{folio.motif}</span>
                  <span className="font-serif text-3xl leading-none opacity-40">{String(idx + 1).padStart(2, '0')}</span>
                </div>
                <div className="folio-grid">
                  {Array.from({ length: 28 }, (_, cell) => (
                    <motion.span
                      key={cell}
                      initial={{ opacity: 0, scale: 0.6 }}
                      whileInView={{ opacity: 1, scale: 1 }}
                      viewport={{ once: true }}
                      transition={{ delay: 0.3 + ((cell * 7 + idx * 3) % 28) * 0.025, duration: 0.35 }}
                      className={`folio-cell level-${(cell * 5 + idx * 11) % 4}`}
                    />
                  ))}
                </div>
                <div className="folio-footer">
                  <span className="font-mono text-[0.6rem] uppercase tracking-[0.2em] opacity-60">Focus</span>
                  <span className="font-serif text-lg leading-tight">{folio.epigraph.split('•')[0].trim()}</span>
                </div>
              </motion.div>
            </li>
          ))}
        </ol>

        {/* Section launcher */}
        <div>
          <p className="eyebrow">Explore</p>
          <div className="mt-6 grid gap-px overflow-hidden rounded-3xl sm:grid-cols-2 lg:grid-cols-3" style={{ backgroundColor: 'var(--border-subtle)', border: '1px solid var(--border-subtle)' }}>
            {sectionCards.map((card, idx) => {
              const Icon = card.icon;
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => onNavigate(card.id)}
                  className="launcher-card group flex flex-col items-start gap-6 p-6 text-start cursor-pointer sm:p-8"
                >
                  <div className="flex w-full items-center justify-between">
                    <span className="font-mono text-[0.62rem] tracking-[0.2em]" style={{ color: 'var(--text-muted)' }}>
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <Icon className="h-4 w-4" style={{ color: 'var(--accent-strong)' }} aria-hidden="true" />
                  </div>
                  <div>
                    <p className="font-serif text-2xl leading-tight sm:text-3xl" style={{ color: 'var(--text-primary)' }}>
                      {card.title}
                      <span className="ms-2 inline-block transition-transform group-hover:translate-x-1" aria-hidden="true">→</span>
                    </p>
                    <p className="mt-2 text-xs leading-relaxed sm:text-sm" style={{ color: 'var(--text-muted)' }}>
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
