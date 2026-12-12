import { motion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  FileSpreadsheet,
  Flame,
  Layers,
  Map,
  Sparkles,
  Target,
  Upload,
} from 'lucide-react';

const ACHIEVE_PILLARS = [
  {
    step: '01',
    title: 'Score High in Paper 1',
    accent: 'clay-card-lavender',
    badgeBg: '#8b5cf6',
    tip: 'Master Teaching & Research Aptitude, Bloom’s Taxonomy, Sampling, and ICT daily—aiming for 35+ accurate answers builds an unbeatable JRF margin.',
  },
  {
    step: '02',
    title: 'Anchor Author + Work + Year',
    accent: 'clay-card-peach',
    badgeBg: '#f43f5e',
    tip: 'Pair every literary theorist and South Asian text with its exact year and core term to ace Chronological Order & Match-the-Following questions.',
  },
  {
    step: '03',
    title: 'Crack Assertion & Statements',
    accent: 'clay-card-butter',
    badgeBg: '#d97706',
    tip: 'Check Statement I and II independently first, then test whether Reason (R) genuinely causes Assertion (A) before choosing Option A or B.',
  },
  {
    step: '04',
    title: 'Revise Keywords Daily',
    accent: 'clay-card-sky',
    badgeBg: '#0284c7',
    tip: 'Spend 15 minutes flipping keyword Flashcards and reading interactive PDF Flipbook definitions on your lagging subject before attempting timed mocks.',
  },
];

const QUIZ_ROADMAP_STAGES = [
  {
    stage: 'Research & Pedagogy',
    title: 'Paper 1 Teaching & Research Aptitude',
    subtitle: 'Bloom’s Taxonomy, Ex-Post Facto designs, Sampling & ICT foundations',
    targetNav: 'quizzes',
    targetPaper: 'Paper 1',
    cta: 'Open Paper 1 Quizzes',
    dotColor: '#8b5cf6',
  },
  {
    stage: 'Critical Lexicon',
    title: 'Keyword & Theorist Recall',
    subtitle: '3D Flashcards for Strategic Essentialism, Third Space & Karisal Seemai',
    targetNav: 'flashcards',
    targetPaper: 'All',
    cta: 'Launch Flashcards',
    dotColor: '#ec4899',
  },
  {
    stage: 'Textual Close Reading',
    title: 'Flipbook & Motion PPT Deep Dive',
    subtitle: 'Click highlighted literary terms & watch animated lecture slides',
    targetNav: 'materials',
    targetPaper: 'Paper 2',
    cta: 'Open Materials & Videos',
    dotColor: '#f59e0b',
  },
  {
    stage: 'NET / SET Exam Craft',
    title: 'All 6 UGC-NET Question Formats',
    subtitle: 'Direct, Assertion-Reason, Match, Chronological, Order & Statement drills',
    targetNav: 'quizzes',
    targetPaper: 'Paper 2',
    cta: 'Attempt 6-Format Quiz',
    dotColor: '#0ea5e9',
  },
  {
    stage: 'Scholarly Reflection',
    title: 'Diagnose Lagging Subjects & Level Up',
    subtitle: 'Review End-of-Quiz Explanations and inspect your weak-subject focus plan',
    targetNav: 'analysis',
    targetPaper: 'All',
    cta: 'View My Analysis',
    dotColor: '#10b981',
  },
];

export default function StudentOverviewLanding({
  user,
  isInstructor,
  currentStudent,
  pendingCount,
  onNavigate,
  onOpenUpload,
}) {
  const hr = new Date().getHours();
  const greeting = hr < 12 ? 'Good Morning' : hr < 17 ? 'Good Afternoon' : 'Good Evening';

  return (
    <div className="space-y-6">
      {/* Motivational NET/SET English Hero Banner */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="clay-banner relative overflow-hidden p-6 sm:p-8"
      >
        <div className="flex flex-col items-center justify-between gap-6 lg:flex-row">
          <div className="flex flex-col items-center gap-5 text-center sm:flex-row sm:text-start">
            <div className="relative shrink-0">
              <img
                src="./lms-avatar.jpg"
                alt=""
                width={140}
                height={140}
                className="h-28 w-28 rounded-3xl object-cover shadow-xl sm:h-36 sm:w-36"
              />
              <motion.span
                aria-hidden="true"
                animate={{ y: [0, -6, 0], rotate: [0, 8, 0] }}
                transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
                className="absolute -right-2 -top-2 flex h-9 w-9 items-center justify-center rounded-full bg-white text-violet-700 shadow-md"
              >
                <Sparkles className="h-4 w-4" />
              </motion.span>
            </div>

            <div className="space-y-2.5 text-indigo-950">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/80 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-violet-900 shadow-sm">
                <Award className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
                <span>Mentored by Mizpah R • 4× UGC-NET (incl. JRF, 99.35%ile)</span>
              </div>

              <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                {greeting}, {user.firstName}! Crack UGC-NET &amp; SET English with Strategy{' '}
                <span aria-hidden="true">✨</span>
              </h2>

              <p className="max-w-xl text-sm font-medium leading-relaxed text-indigo-950/85">
                {isInstructor
                  ? 'Welcome to your Professor Command Hub. Approve student logins below, upload Excel/Word quizzes, Flipbooks, PPTs & YouTube lectures, or jump to any module from the top bar.'
                  : `Every JRF scholar begins with disciplined daily revision. Follow the 5-stage quiz roadmap below, master all 6 UGC-NET question formats, and turn your weakest topic into your highest-scoring edge.`}
              </p>

              <div className="flex flex-wrap justify-center gap-2.5 pt-1 sm:justify-start">
                {isInstructor ? (
                  <>
                    <button
                      type="button"
                      onClick={() => onOpenUpload('import')}
                      className="clay-pill-purple inline-flex min-h-11 items-center gap-2 px-5 py-2.5 text-xs font-extrabold cursor-pointer"
                    >
                      <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
                      <span>Import Excel / Word Quiz</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenUpload('material')}
                      className="rounded-full bg-white/90 px-4 py-2.5 text-xs font-extrabold text-violet-900 shadow-sm hover:bg-white cursor-pointer"
                    >
                      <Upload className="me-1.5 inline h-3.5 w-3.5" aria-hidden="true" />
                      Upload Flipbook / PPT / Video
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => onNavigate('quizzes', 'All')}
                      className="clay-pill-purple inline-flex min-h-11 items-center gap-2 px-5 py-2.5 text-xs font-extrabold cursor-pointer"
                    >
                      <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
                      <span>Go to Timed Quizzes</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate('flashcards', 'All')}
                      className="rounded-full bg-white/90 px-4 py-2.5 text-xs font-extrabold text-violet-900 shadow-sm hover:bg-white cursor-pointer"
                    >
                      <Layers className="me-1.5 inline h-3.5 w-3.5" aria-hidden="true" />
                      Revise Exam Flashcards
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="clay-card-butter hidden shrink-0 flex-col items-center justify-center p-4 text-center xl:flex w-40">
            <Flame className="h-8 w-8 text-amber-600" aria-hidden="true" />
            <p className="mt-1.5 text-lg font-black text-indigo-950">
              {isInstructor
                ? `${pendingCount} Pending`
                : `Level ${currentStudent?.levelNumber || 2}`}
            </p>
            <p className="text-[11px] font-bold text-amber-900">
              {isInstructor
                ? 'Student Approvals'
                : `${currentStudent?.streakDays ?? 0}-Day Study Streak`}
            </p>
          </div>
        </div>
      </motion.section>

      {/* How to Achieve in NET / SET English Exam */}
      <section aria-labelledby="how-to-achieve-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Compass className="h-5 w-5 text-violet-700" aria-hidden="true" />
            <h3 id="how-to-achieve-heading" className="text-lg font-extrabold text-indigo-950">
              How to Achieve JRF &amp; Top Ranks in NET / SET English
            </h3>
          </div>
          <span className="text-xs font-bold text-violet-700">4-Pillar Exam Blueprint</span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {ACHIEVE_PILLARS.map((item, idx) => (
            <motion.article
              key={item.step}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: idx * 0.06 }}
              whileHover={{ y: -4 }}
              className={`${item.accent} p-5 flex flex-col justify-between`}
            >
              <div>
                <span
                  className="inline-flex h-8 w-8 items-center justify-center rounded-xl font-mono text-xs font-black text-white shadow-md"
                  style={{ backgroundColor: item.badgeBg }}
                >
                  {item.step}
                </span>
                <h4 className="mt-3 text-base font-extrabold text-indigo-950">{item.title}</h4>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-700">{item.tip}</p>
              </div>
            </motion.article>
          ))}
        </div>
      </section>

      {/* Motion Roadmap for Quizzes & Exam Mastery */}
      <section aria-labelledby="quiz-roadmap-heading" className="clay-card p-5 sm:p-7">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Map className="h-5 w-5 text-violet-700" aria-hidden="true" />
              <h3 id="quiz-roadmap-heading" className="text-lg font-extrabold text-indigo-950">
                Interactive Quiz &amp; Revision Motion Roadmap
              </h3>
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              Follow the 5 guided milestones—click any stage to jump straight to its dedicated page.
            </p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-violet-100 px-3 py-1 text-xs font-extrabold text-violet-800">
            <Target className="h-3.5 w-3.5" aria-hidden="true" />
            Step-by-Step Path
          </span>
        </div>

        <ol className="relative space-y-4 border-s-2 border-violet-200 ps-6" role="list">
          {QUIZ_ROADMAP_STAGES.map((node, idx) => (
            <motion.li
              key={node.stage}
              initial={{ opacity: 0, x: -16 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.38, delay: idx * 0.08 }}
              whileHover={{ x: 4 }}
              className="relative flex flex-col justify-between gap-3 rounded-2xl bg-[#fdf9f6] p-4 border border-violet-100 shadow-sm sm:flex-row sm:items-center"
            >
              {/* Animated Pulse Node */}
              <motion.span
                aria-hidden="true"
                animate={{ scale: [1, 1.16, 1] }}
                transition={{ duration: 2.4, repeat: Infinity, delay: idx * 0.3 }}
                className="absolute -start-[33px] top-6 flex h-4 w-4 items-center justify-center rounded-full border-2 border-white shadow-md"
                style={{ backgroundColor: node.dotColor }}
              />

              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span
                    className="rounded-full px-2.5 py-0.5 font-mono text-[11px] font-extrabold text-white"
                    style={{ backgroundColor: node.dotColor }}
                  >
                    {node.stage}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-500">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                    {node.targetPaper === 'All' ? 'Paper 1 & 2' : node.targetPaper}
                  </span>
                </div>
                <h4 className="text-sm font-extrabold text-indigo-950 sm:text-base">
                  {node.title}
                </h4>
                <p className="text-xs text-slate-600">{node.subtitle}</p>
              </div>

              <button
                type="button"
                onClick={() => onNavigate(node.targetNav, node.targetPaper)}
                className="clay-pill-purple inline-flex shrink-0 items-center justify-center gap-1.5 px-4 py-2 text-xs font-extrabold cursor-pointer"
              >
                <span>{node.cta}</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </motion.li>
          ))}
        </ol>
      </section>

      {/* Quick Portal Directory Cards (Only redirects when clicked) */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            id: 'quizzes',
            title: 'Quizzes Page',
            desc: '6-format timed mocks & end-of-quiz explanations',
            cardClass: 'clay-card-peach',
            icon: ClipboardCheck,
            iconColor: 'bg-rose-500',
          },
          {
            id: 'flashcards',
            title: 'Flashcards Page',
            desc: '3D keyword cards, authors, years & exam tips',
            cardClass: 'clay-card-lavender',
            icon: Layers,
            iconColor: 'bg-violet-600',
          },
          {
            id: 'materials',
            title: 'Materials & Videos',
            desc: 'Interactive PDF Flipbooks, Motion PPTs & YouTube',
            cardClass: 'clay-card-butter',
            icon: BookOpen,
            iconColor: 'bg-amber-500',
          },
          {
            id: 'analysis',
            title: 'Analysis Page',
            desc: 'Progress bars, weak-subject focus, bar & pie charts',
            cardClass: 'clay-card-sky',
            icon: Target,
            iconColor: 'bg-sky-600',
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => onNavigate(card.id, 'All')}
              className={`${card.cardClass} flex flex-col items-start justify-between p-4 text-start transition-transform hover:-translate-y-1 cursor-pointer`}
            >
              <div className={`flex h-10 w-10 items-center justify-center rounded-2xl ${card.iconColor} text-white shadow-md`}>
                <Icon className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="mt-3">
                <p className="text-sm font-extrabold text-indigo-950">{card.title} →</p>
                <p className="mt-0.5 text-xs text-slate-600">{card.desc}</p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
