import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  Bell,
  BookOpen,
  Check,
  ClipboardCheck,
  Clock,
  Crown,
  Edit3,
  FileSpreadsheet,
  FileText,
  Flame,
  Home,
  Layers,
  Lock,
  LogOut,
  Menu,
  Play,
  Plus,
  Presentation,
  Search,
  Sparkles,
  Target,
  Trash2,
  Unlock,
  Upload,
  UserCheck,
  Users,
  Video,
  X,
} from 'lucide-react';
import LmsCharts from './LmsCharts';
import LmsNotificationBar, { LmsNotificationDrawer } from './LmsNotificationBar';
import LmsUploadModal from './LmsUploadModal';
import QuizPlayerModal from './QuizPlayerModal';
import FlashcardStudio from './FlashcardStudio';
import TopicGrid, { groupByTopic } from './TopicGrid';
import InteractivePptModal from './InteractivePptModal';
import InteractiveFlipbookModal from './InteractiveFlipbookModal';
import StudentOverviewLanding from './StudentOverviewLanding';
import { computeLevelFromScore, diagnoseStudentSubjects } from './lmsData';

const SIDEBAR_ITEMS = [
  { id: 'dashboard', label: 'Overview', icon: Home },
  { id: 'quizzes', label: 'Quizzes', icon: ClipboardCheck },
  { id: 'flashcards', label: 'Revision', icon: Layers },
  { id: 'materials', label: 'Materials & Videos', icon: BookOpen },
  { id: 'analysis', label: 'Analysis', icon: BarChart3 },
];

const TOP_SECTION_TABS = [
  { id: 'dashboard', label: 'Overview', icon: Home },
  { id: 'quizzes', label: 'Quizzes', icon: ClipboardCheck },
  { id: 'flashcards', label: 'Revision', icon: Layers },
  { id: 'materials', label: 'Materials & Videos', icon: BookOpen },
  { id: 'analysis', label: 'Analysis', icon: BarChart3 },
];

const CONTENT_FILTERS = [
  { id: 'all', label: 'All Materials & Videos' },
  { id: 'material', label: 'PDF Flipbooks' },
  { id: 'ppt', label: 'Interactive PPT' },
  { id: 'video', label: 'YouTube Videos' },
];

function getGreeting() {
  const hr = new Date().getHours();
  if (hr < 12) return 'Good Morning';
  if (hr < 17) return 'Good Afternoon';
  return 'Good Evening';
}

function getContentBadgeStyle(type) {
  if (type === 'quiz') return { bg: 'linear-gradient(135deg, #f472b6, #db2777)', icon: ClipboardCheck };
  if (type === 'video') return { bg: 'linear-gradient(135deg, #60a5fa, #2563eb)', icon: Video };
  if (type === 'ppt') return { bg: 'linear-gradient(135deg, #fb923c, #ea580c)', icon: Presentation };
  return { bg: 'linear-gradient(135deg, #a78bfa, #7c3aed)', icon: FileText };
}

export default function LmsDashboard({
  user,
  lmsState,
  rosterError,
  onReviewStudent,
  onUpdateState,
  onLogout,
  onBackToPortfolio,
  onOpenPortfolioEditor,
}) {
  const isInstructor = user.role === 'instructor';
  const [activeNav, setActiveNav] = useState('dashboard');
  const [paperFilter, setPaperFilter] = useState('All'); // 'All' | 'Paper 1' | 'Paper 2'
  const [contentFilter, setContentFilter] = useState('all');
  const [topicFilter, setTopicFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [uploadModal, setUploadModal] = useState({ open: false, type: 'quiz' });
  const [activePlayerItem, setActivePlayerItem] = useState(null);
  const [activePptItem, setActivePptItem] = useState(null);
  const [activeFlipbookItem, setActiveFlipbookItem] = useState(null);
  const [selectedStudentId, setSelectedStudentId] = useState(
    lmsState.students[0]?.id || ''
  );
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const mobileDrawerRef = useRef(null);
  const flashcardsSectionRef = useRef(null);

  useEffect(() => {
    const dialog = mobileDrawerRef.current;
    if (!dialog) return;
    if (mobileSidebarOpen && !dialog.open) dialog.showModal();
    else if (!mobileSidebarOpen && dialog.open) dialog.close();
  }, [mobileSidebarOpen]);

  const currentStudent = useMemo(() => {
    if (isInstructor) {
      return (
        lmsState.students.find((s) => s.id === selectedStudentId) || lmsState.students[0] || null
      );
    }
    return (
      lmsState.students.find((s) => s.email.toLowerCase() === user.email.toLowerCase()) || user
    );
  }, [isInstructor, lmsState.students, selectedStudentId, user]);

  const diagnosis = useMemo(
    () => diagnoseStudentSubjects(currentStudent?.subjectScores),
    [currentStudent]
  );

  const unreadCount = useMemo(
    () => lmsState.notifications.filter((n) => n.unread).length,
    [lmsState.notifications]
  );

  const handleSelectNav = (navId, nextPaper) => {
    setActiveNav(navId);
    setMobileSidebarOpen(false);
    if (nextPaper) setPaperFilter(nextPaper);
    setTopicFilter('');
    if (navId === 'quizzes') setContentFilter('quiz');
    else if (navId === 'materials') setContentFilter('all');
    else if (navId === 'dashboard') setContentFilter('all');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const quizTopics = useMemo(
    () =>
      groupByTopic(
        lmsState.contents.filter(
          (c) => c.type === 'quiz' && (paperFilter === 'All' || c.paper === paperFilter)
        )
      ),
    [lmsState.contents, paperFilter]
  );
  const quizTopic = quizTopics.some((t) => t.name === topicFilter) ? topicFilter : '';

  const filteredContents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return lmsState.contents.filter((item) => {
      if (paperFilter !== 'All' && item.paper !== paperFilter) return false;
      if (activeNav === 'quizzes' && item.type !== 'quiz') return false;
      if (activeNav === 'quizzes' && quizTopic && (item.subject || 'General') !== quizTopic) return false;
      if (activeNav === 'materials') {
        if (item.type === 'quiz') return false;
        if (contentFilter !== 'all' && item.type !== contentFilter) return false;
      }
      if (
        q &&
        !item.title.toLowerCase().includes(q) &&
        !item.module.toLowerCase().includes(q) &&
        !item.description.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [activeNav, contentFilter, lmsState.contents, paperFilter, quizTopic, searchQuery]);

  const quizCount = lmsState.contents.filter((c) => c.type === 'quiz').length;
  const videoCount = lmsState.contents.filter((c) => c.type === 'video').length;
  const docCount = lmsState.contents.filter((c) => c.type === 'material' || c.type === 'ppt').length;
  const pendingCount = lmsState.pendingStudents?.length || 0;

  const avgCohortScore = useMemo(() => {
    if (!lmsState.students.length) return 0;
    return Math.round(
      lmsState.students.reduce((acc, s) => acc + s.avgScore, 0) / lmsState.students.length
    );
  }, [lmsState.students]);

  const handleOpenContent = (item) => {
    if (item.type === 'ppt') setActivePptItem(item);
    else if (item.type === 'material') setActiveFlipbookItem(item);
    else setActivePlayerItem(item);
  };

  const handlePublishContent = (newItem) => {
    const newNotif = {
      id: `notif-${Date.now()}`,
      title: `New ${newItem.paper} ${newItem.type.toUpperCase()}`,
      message: `${user.name} published "${newItem.title}" to Student Portal.`,
      time: 'Just now',
      kind: newItem.type,
      unread: true,
    };
    onUpdateState((prev) => ({
      ...prev,
      contents: [newItem, ...prev.contents],
      notifications: [newNotif, ...prev.notifications],
    }));
  };

  const handleDeleteContent = (itemId) => {
    if (!window.confirm('Remove this for every student?')) return;
    onUpdateState((prev) => ({
      ...prev,
      contents: prev.contents.filter((c) => c.id !== itemId),
    }));
  };

  const handleToggleQuizLock = (quizId) => {
    onUpdateState((prev) => ({
      ...prev,
      contents: prev.contents.map((c) =>
        c.id === quizId ? { ...c, isLocked: !c.isLocked, releaseAt: null } : c
      ),
    }));
  };

  const handleUpdateQuizTimer = (quizId, minutes) => {
    onUpdateState((prev) => ({
      ...prev,
      contents: prev.contents.map((c) =>
        c.id === quizId
          ? { ...c, timerMinutes: Math.max(1, Number(minutes) || 10), duration: `${minutes} mins` }
          : c
      ),
    }));
  };

  const handleCompleteItem = (item, quizPct, answersMap = {}) => {
    if (isInstructor) return;
    onUpdateState((prev) => {
      const targetEmail = (currentStudent?.email || user.email).toLowerCase();
      const existing = prev.students.find((s) => s.email.toLowerCase() === targetEmail);
      const baseStudent = existing || currentStudent || user;
      const completedSet = new Set(baseStudent.completedIds || []);
      completedSet.add(item.id);

      const newProgress = Math.min(100, (baseStudent.progress || 0) + 8);
      const newAvgScore =
        quizPct !== null && quizPct !== undefined
          ? Math.round(((baseStudent.avgScore || quizPct) + quizPct) / 2)
          : baseStudent.avgScore;
      const { level, levelNumber } = computeLevelFromScore(newProgress);

      const nextSubjectScores = { ...(baseStudent.subjectScores || {}) };
      if (item.subject && quizPct !== null && quizPct !== undefined) {
        const prevSubj = nextSubjectScores[item.subject] ?? quizPct;
        nextSubjectScores[item.subject] = Math.round((prevSubj + quizPct) / 2);
      }

      const updatedStudent = {
        ...baseStudent,
        progress: newProgress,
        avgScore: newAvgScore,
        level,
        levelNumber,
        completedIds: Array.from(completedSet),
        subjectScores: nextSubjectScores,
        quizResults:
          quizPct !== null && quizPct !== undefined
            ? {
                ...(baseStudent.quizResults || {}),
                [item.id]: {
                  pct: quizPct,
                  score: quizPct,
                  correctCount: Math.round(((item.questions?.length || 1) * quizPct) / 100),
                  total: item.questions?.length || 1,
                  answers: answersMap,
                  date: 'Just now',
                },
              }
            : baseStudent.quizResults || {},
      };

      const nextStudents = existing
        ? prev.students.map((s) =>
            s.email.toLowerCase() === targetEmail ? updatedStudent : s
          )
        : [updatedStudent, ...prev.students];

      const newNotif = {
        id: `notif-${Date.now()}`,
        title: quizPct !== null ? 'Quiz Completed' : 'Module Completed',
        message:
          quizPct !== null
            ? `${updatedStudent.name} scored ${quizPct}% on "${item.title}" (${level}).`
            : `${updatedStudent.name} completed "${item.title}".`,
        time: 'Just now',
        kind: 'level',
        unread: true,
      };

      return {
        ...prev,
        students: nextStudents,
        notifications: [newNotif, ...prev.notifications],
      };
    });
  };

  const handleAddFlashcard = (newCard) => {
    onUpdateState((prev) => ({
      ...prev,
      flashcards: [...(prev.flashcards || []), newCard],
      // A blank row is announced by nobody until it is filled in
      notifications: !newCard.keyword ? prev.notifications : [
        {
          id: `notif-${Date.now()}`,
          title: 'New Revision Flashcard Added',
          message: `Added keyword "${newCard.keyword}" to ${newCard.paper} Revision Deck.`,
          time: 'Just now',
          kind: 'flashcard',
          unread: true,
        },
        ...prev.notifications,
      ],
    }));
  };

  const handleUpdateFlashcard = (cardId, patch) => {
    onUpdateState((prev) => ({
      ...prev,
      flashcards: (prev.flashcards || []).map((c) =>
        c.id === cardId ? { ...c, ...patch } : c
      ),
    }));
  };

  const handleDeleteFlashcard = (cardId) => {
    onUpdateState((prev) => ({
      ...prev,
      flashcards: (prev.flashcards || []).filter((c) => c.id !== cardId),
    }));
  };

  const handleUpdateFlashcardSet = (flashcardSet) => {
    onUpdateState((prev) => ({ ...prev, flashcardSet }));
  };

  const handleClearAllFlashcards = () => {
    onUpdateState((prev) => ({
      ...prev,
      flashcards: [],
    }));
  };

  const handleImportFlashcards = (importedCards, sourceLabel = 'Google Sheets / Docs') => {
    if (!Array.isArray(importedCards) || importedCards.length === 0) return;
    onUpdateState((prev) => ({
      ...prev,
      flashcards: [...importedCards, ...(prev.flashcards || [])],
      notifications: [
        {
          id: `notif-${Date.now()}`,
          title: `Imported ${importedCards.length} Flashcards`,
          message: `Added ${importedCards.length} revision cards from ${sourceLabel}.`,
          time: 'Just now',
          kind: 'flashcard',
          unread: true,
        },
        ...prev.notifications,
      ],
    }));
  };

  const handleMarkAllRead = () => {
    onUpdateState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, unread: false })),
    }));
  };

  const handleDismissNotif = (id) => {
    onUpdateState((prev) => ({
      ...prev,
      notifications: prev.notifications.filter((n) => n.id !== id),
    }));
  };

  const handleBroadcast = (text) => {
    const newNotif = {
      id: `notif-${Date.now()}`,
      title: 'Professor Announcement',
      message: text,
      time: 'Just now',
      kind: 'announcement',
      unread: true,
    };
    onUpdateState((prev) => ({
      ...prev,
      notifications: [newNotif, ...prev.notifications],
    }));
  };

  const SidebarContent = () => (
    <div className="flex h-full flex-col justify-between p-5">
      <div>
        <div className="flex flex-col items-center text-center">
          <div className="h-18 w-18 overflow-hidden rounded-full border-4 border-white/60 shadow-lg">
            <img
              src="./lms-avatar.jpg"
              alt={user.name}
              className="h-full w-full object-cover"
            />
          </div>
          <p className="mt-3 text-lg font-extrabold text-white">
            Hi, {user.firstName}! <span aria-hidden="true">👋</span>
          </p>
          <span className="mt-0.5 rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-bold text-purple-50">
            {isInstructor
              ? 'Professor Portal'
              : `Level ${currentStudent?.levelNumber || 3} • ${currentStudent?.level || 'Learner'}`}
          </span>
        </div>

        <nav aria-label="LMS Navigation" className="mt-6 space-y-1.5">
          {SIDEBAR_ITEMS.map((nav) => {
            const Icon = nav.icon;
            const active = activeNav === nav.id;
            return (
              <button
                key={nav.id}
                type="button"
                onClick={() => handleSelectNav(nav.id)}
                className={`flex min-h-11 w-full items-center gap-3 px-4 py-2.5 text-sm font-bold transition-all cursor-pointer ${
                  active
                    ? 'clay-sidebar-active'
                    : 'rounded-2xl text-purple-100 hover:bg-white/15 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{nav.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="mt-6 space-y-3">
        <div className="clay-card-peach p-4 text-center text-indigo-950">
          <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-200/80 shadow-sm">
            <Crown className="h-5 w-5 text-amber-600" aria-hidden="true" />
          </div>
          <p className="text-xs font-extrabold text-indigo-950">
            {isInstructor ? 'Excel / Word Import' : `${currentStudent?.level || 'Proficient'} Tier`}
          </p>
          <p className="mt-1 text-[11px] leading-snug text-slate-600">
            {isInstructor
              ? `${pendingCount} pending student approval${pendingCount === 1 ? '' : 's'}`
              : `Focus: ${diagnosis.weakestSubject}`}
          </p>
          {isInstructor ? (
            <button
              type="button"
              onClick={() => setUploadModal({ open: true, type: 'import' })}
              className="clay-pill-peach mt-3 w-full py-2 text-xs font-extrabold cursor-pointer"
            >
              + Upload Test File
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setActiveNav('flashcards')}
              className="clay-pill-peach mt-3 w-full py-2 text-xs font-extrabold cursor-pointer"
            >
              Revise Keywords
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={onBackToPortfolio}
          className="flex min-h-10 w-full items-center justify-center gap-2 rounded-2xl bg-white/15 px-3 py-2 text-xs font-bold text-white hover:bg-white/25 cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to Portfolio</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="lms-canvas px-3 py-4 sm:px-6 sm:py-6">
      <div className="clay-shell mx-auto max-w-[1360px] p-3 sm:p-5">
        <div className="grid gap-5 lg:grid-cols-[240px_1fr]">
          <aside className="clay-sidebar hidden lg:block">
            <SidebarContent />
          </aside>

          <dialog
            ref={mobileDrawerRef}
            aria-label="LMS Menu"
            onCancel={(e) => {
              e.preventDefault();
              setMobileSidebarOpen(false);
            }}
            className="clay-dialog max-w-xs! bg-transparent! shadow-none!"
          >
            <div className="clay-sidebar relative">
              <button
                type="button"
                onClick={() => setMobileSidebarOpen(false)}
                aria-label="Close LMS menu"
                className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/20 text-white cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
              <SidebarContent />
            </div>
          </dialog>

          <div className="min-w-0 space-y-5">
            {/* Top Bar */}
            <header className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setMobileSidebarOpen(true)}
                  aria-label="Open LMS sidebar"
                  className="clay-card flex h-11 w-11 items-center justify-center lg:hidden cursor-pointer"
                >
                  <Menu className="h-5 w-5 text-violet-700" aria-hidden="true" />
                </button>
                <div>
                  <h1 className="text-2xl font-extrabold tracking-tight text-indigo-950">
                    {isInstructor ? 'Professor Portal' : 'Student Portal'}
                  </h1>
                </div>
              </div>

              <search className="order-3 w-full sm:order-2 sm:max-w-xs md:max-w-sm">
                <label htmlFor="lms-search" className="visually-hidden">
                  Search quizzes, flipbooks, PPTs, or YouTube videos
                </label>
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    id="lms-search"
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search Paper 1 / Paper 2 resources..."
                    className="clay-input min-h-11! rounded-full! py-2! ps-10! text-sm!"
                  />
                </div>
              </search>

              <div className="relative order-2 flex items-center gap-2.5 sm:order-3">
                {isInstructor && onOpenPortfolioEditor && (
                  <button
                    type="button"
                    onClick={onOpenPortfolioEditor}
                    className="clay-pill-purple inline-flex h-11 items-center gap-1.5 px-3.5 text-xs font-extrabold cursor-pointer"
                  >
                    <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">Edit Portfolio</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setNotifOpen((o) => !o)}
                  aria-expanded={notifOpen}
                  aria-label={`Notifications (${unreadCount} unread)`}
                  className="clay-card relative flex h-11 w-11 items-center justify-center rounded-full! cursor-pointer"
                >
                  <Bell className="h-5 w-5 text-violet-700" aria-hidden="true" />
                  {unreadCount > 0 && (
                    <motion.span
                      initial={{ scale: 0.7 }}
                      animate={{ scale: 1 }}
                      className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-black text-white shadow"
                    >
                      {unreadCount}
                    </motion.span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={onLogout}
                  className="clay-card inline-flex h-11 items-center gap-2 rounded-full! px-3.5 text-xs font-bold text-indigo-950 hover:bg-violet-50 cursor-pointer"
                >
                  <LogOut className="h-4 w-4 text-violet-700" aria-hidden="true" />
                  <span className="hidden sm:inline">Switch / Sign Out</span>
                </button>

                <AnimatePresence>
                  <LmsNotificationDrawer
                    open={notifOpen}
                    notifications={lmsState.notifications}
                    isInstructor={isInstructor}
                    onClose={() => setNotifOpen(false)}
                    onMarkAllRead={handleMarkAllRead}
                    onDismiss={handleDismissNotif}
                    onSendBroadcast={handleBroadcast}
                  />
                </AnimatePresence>
              </div>
            </header>

            {/* Top Separate Landing Page Buttons (Overview, Quizzes, Flashcards, Materials & Videos, Analysis) */}
            <div className="clay-card flex flex-col gap-3 px-4 py-3.5">
              <div
                role="tablist"
                aria-label="Portal sections"
                className="flex flex-wrap items-center justify-between gap-2"
              >
                <div className="flex flex-wrap items-center gap-2">
                  {TOP_SECTION_TABS.map((tab) => {
                    const Icon = tab.icon;
                    const active = activeNav === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => handleSelectNav(tab.id)}
                        className={`inline-flex min-h-10 items-center gap-2 rounded-full px-4 py-2 text-xs font-extrabold transition-all cursor-pointer sm:px-5 sm:text-sm ${
                          active
                            ? 'clay-pill-purple text-white'
                            : 'bg-violet-50 text-indigo-950 hover:bg-violet-100'
                        }`}
                      >
                        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{tab.label}</span>
                        {tab.id === 'quizzes' && (
                          <span
                            className={`rounded-full px-1.5 py-0.5 text-[10px] font-black ${
                              active ? 'bg-white/25 text-white' : 'bg-white text-violet-800'
                            }`}
                          >
                            {quizCount}
                          </span>
                        )}
                        {tab.id === 'flashcards' && (
                          <span
                            className={`rounded-full px-1.5 py-0.5 text-[10px] font-black ${
                              active ? 'bg-white/25 text-white' : 'bg-white text-violet-800'
                            }`}
                          >
                            {lmsState.flashcards?.length || 0}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {activeNav !== 'dashboard' && (
                  <button
                    type="button"
                    onClick={() => handleSelectNav('dashboard')}
                    className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3.5 py-1.5 text-xs font-bold text-indigo-950 hover:bg-slate-200 cursor-pointer"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Back to Hero &amp; Roadmap</span>
                  </button>
                )}
              </div>

              {/* Paper 1 & Paper 2 Buttons (Visible inside dedicated Quizzes, Flashcards & Materials pages) */}
              {(activeNav === 'quizzes' ||
                activeNav === 'flashcards' ||
                activeNav === 'materials') && (
                <div
                  role="group"
                  aria-label="Paper selection"
                  className="flex flex-wrap items-center justify-between gap-2 border-t border-violet-100 pt-3"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-violet-800">
                      Exam Paper:
                    </span>
                    <button
                      type="button"
                      onClick={() => setPaperFilter('Paper 1')}
                      aria-pressed={paperFilter === 'Paper 1'}
                      className={`min-h-9 rounded-full px-4 py-1.5 text-xs font-extrabold transition-all cursor-pointer ${
                        paperFilter === 'Paper 1'
                          ? 'clay-pill-peach text-white'
                          : 'bg-violet-50 text-indigo-950 hover:bg-violet-100'
                      }`}
                    >
                      Paper 1 (Teaching &amp; Research)
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaperFilter('Paper 2')}
                      aria-pressed={paperFilter === 'Paper 2'}
                      className={`min-h-9 rounded-full px-4 py-1.5 text-xs font-extrabold transition-all cursor-pointer ${
                        paperFilter === 'Paper 2'
                          ? 'clay-pill-peach text-white'
                          : 'bg-violet-50 text-indigo-950 hover:bg-violet-100'
                      }`}
                    >
                      Paper 2 (English Literature)
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaperFilter('All')}
                      aria-pressed={paperFilter === 'All'}
                      className={`min-h-9 rounded-full px-3.5 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                        paperFilter === 'All'
                          ? 'bg-indigo-950 text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      All Papers
                    </button>
                  </div>

                  <span className="text-xs font-bold text-slate-500">
                    Showing: {paperFilter === 'All' ? 'Paper 1 & Paper 2' : paperFilter}
                  </span>
                </div>
              )}
            </div>

            {/* ============================================================
                FRONT OVERVIEW LANDING PAGE (Motivational Hero + NET/SET Strategy + Motion Roadmap)
                ============================================================ */}
            {activeNav === 'dashboard' && (
              <>
                <StudentOverviewLanding
                  user={user}
                  isInstructor={isInstructor}
                  currentStudent={currentStudent}
                  pendingCount={pendingCount}
                  onNavigate={handleSelectNav}
                  onOpenUpload={(uploadType) => setUploadModal({ open: true, type: uploadType })}
                />

                {/* Professor Pending Student Login Approvals Panel */}
                {isInstructor && (
                  <section
                    aria-labelledby="approvals-heading"
                    className="clay-card-peach min-w-0 p-5 sm:p-6"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <UserCheck className="h-5 w-5 text-rose-700" aria-hidden="true" />
                        <h3 id="approvals-heading" className="text-base font-extrabold text-indigo-950">
                          Student Login Approval Queue ({pendingCount} Pending)
                        </h3>
                      </div>
                      <span className="text-xs font-bold text-rose-800">
                        Accept students before they enter the Student Portal
                      </span>
                    </div>

                    {rosterError && (
                      <p role="alert" className="mt-3 text-xs font-bold text-red-700">
                        {rosterError}
                      </p>
                    )}

                    {pendingCount === 0 ? (
                      <p className="mt-3 text-xs font-semibold text-slate-600">
                        All student login requests have been reviewed.
                      </p>
                    ) : (
                      <ul className="mt-4 grid gap-3 sm:grid-cols-2" role="list">
                        {lmsState.pendingStudents.map((p) => (
                          <li
                            key={p.id}
                            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white/90 p-3.5 shadow-sm"
                          >
                            <div className="min-w-0">
                              <p className="text-sm font-extrabold text-indigo-950">{p.name}</p>
                              <p className="truncate text-xs text-slate-600">{p.email}</p>
                              <p className="mt-0.5 text-[11px] font-bold text-violet-700">
                                {[p.phone, p.district, p.targetPaper].filter(Boolean).join(' • ')} •
                                Requested {p.requestedAt}
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => onReviewStudent(p.id, 'approved')}
                                className="inline-flex h-9 items-center gap-1 rounded-full bg-emerald-600 px-3.5 text-xs font-extrabold text-white shadow-sm hover:bg-emerald-700 cursor-pointer"
                              >
                                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                Accept
                              </button>
                              <button
                                type="button"
                                onClick={() => onReviewStudent(p.id, 'declined')}
                                className="inline-flex h-9 items-center gap-1 rounded-full bg-rose-100 px-3 text-xs font-bold text-rose-800 hover:bg-rose-200 cursor-pointer"
                              >
                                Decline
                              </button>
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>
                )}
              </>
            )}

            {/* ============================================================
                ANALYSIS VIEW (Only opens when user clicks "Analysis")
                ============================================================ */}
            {activeNav === 'analysis' && (
              <div className="space-y-5">
                {currentStudent && (
                  <section
                    aria-labelledby="individual-diagnosis-heading"
                    className="clay-card min-w-0 p-5 sm:p-6"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3
                          id="individual-diagnosis-heading"
                          className="text-base font-extrabold text-indigo-950"
                        >
                          Individual Progress &amp; Weak-Subject Focus Plan — {currentStudent.name}
                        </h3>
                        <p className="text-xs text-slate-500">
                          Tracks per-subject scores, pinpoints where {currentStudent.firstName} lags
                          behind, and recommends how to concentrate.
                        </p>
                      </div>

                      {isInstructor && (
                        <div className="flex items-center gap-2">
                          <label
                            htmlFor="inspect-student"
                            className="text-xs font-bold text-violet-800"
                          >
                            Inspect Student:
                          </label>
                          <select
                            id="inspect-student"
                            value={currentStudent.id}
                            onChange={(e) => setSelectedStudentId(e.target.value)}
                            className="clay-input min-h-9! w-auto! rounded-full! py-1! text-xs!"
                          >
                            {lmsState.students.map((s) => (
                              <option key={s.id} value={s.id}>
                                {s.name} ({s.progress}%)
                              </option>
                            ))}
                          </select>
                        </div>
                      )}
                    </div>

                    <div className="mt-4 rounded-2xl bg-[#fdf9f6] p-4 border border-violet-100">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm font-extrabold text-indigo-950">
                          Overall Syllabus Mastery • Level {currentStudent.levelNumber} (
                          {currentStudent.level})
                        </span>
                        <span className="font-mono text-sm font-black text-violet-800">
                          {currentStudent.progress}%
                        </span>
                      </div>
                      <div className="mt-2">
                        <progress
                          className="clay-progress"
                          max={100}
                          value={currentStudent.progress}
                          aria-label="Individual overall progress"
                        />
                      </div>
                    </div>

                    <div className="mt-4 grid gap-5 lg:grid-cols-12">
                      <div className="space-y-2.5 lg:col-span-7">
                        {diagnosis.allSubjects.map((subj) => (
                          <div key={subj.name} className="space-y-1">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-bold text-indigo-950">
                                <span className="me-1.5 rounded bg-violet-100 px-1.5 py-0.5 text-[10px] font-extrabold text-violet-800">
                                  {subj.paper}
                                </span>
                                {subj.name}
                              </span>
                              <span
                                className={`font-mono font-extrabold ${
                                  subj.needsFocus ? 'text-rose-700' : 'text-emerald-700'
                                }`}
                              >
                                {subj.score}% {subj.needsFocus ? '• Lagging' : ''}
                              </span>
                            </div>
                            <progress
                              className="clay-progress"
                              max={100}
                              value={subj.score}
                              aria-label={`${subj.name} score`}
                            />
                          </div>
                        ))}
                      </div>

                      <div className="clay-card-butter flex flex-col justify-between p-4 sm:p-5 lg:col-span-5">
                        <div>
                          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-amber-900">
                            <AlertTriangle className="h-4 w-4 text-rose-600" aria-hidden="true" />
                            <span>Lagging Subject Diagnosis</span>
                          </div>
                          <p className="mt-2 text-lg font-black text-indigo-950">
                            {diagnosis.weakestSubject} ({diagnosis.weakestScore}%)
                          </p>
                          <p className="mt-1 text-xs font-bold text-violet-800">
                            {diagnosis.guide.paper} • How to Concentrate:
                          </p>
                          <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
                            {diagnosis.guide.tip}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setPaperFilter(diagnosis.guide.paper);
                            handleSelectNav('flashcards');
                          }}
                          className="clay-pill-purple mt-4 inline-flex h-10 items-center justify-center gap-1.5 px-4 text-xs font-extrabold cursor-pointer"
                        >
                          <Target className="h-4 w-4" aria-hidden="true" />
                          <span>{diagnosis.guide.actionLabel}</span>
                        </button>
                      </div>
                    </div>
                  </section>
                )}

                <LmsCharts weeklyActivity={lmsState.weeklyActivity} students={lmsState.students} />

                <section
                  aria-labelledby="student-progress-heading"
                  className="clay-card min-w-0 p-5 sm:p-6"
                >
                  <div className="mb-4 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <BarChart3 className="h-5 w-5 text-violet-700" aria-hidden="true" />
                      <h3
                        id="student-progress-heading"
                        className="text-base font-extrabold text-indigo-950"
                      >
                        Student Progress &amp; Levels Leaderboard
                      </h3>
                    </div>
                    <span className="text-xs font-bold text-violet-700">
                      {lmsState.students.length} Approved Learners
                    </span>
                  </div>

                  <ul className="grid gap-3 md:grid-cols-2" role="list">
                    {lmsState.students.map((stu) => {
                      const stuDiag = diagnoseStudentSubjects(stu.subjectScores);
                      const isMe =
                        !isInstructor && stu.email.toLowerCase() === user.email.toLowerCase();
                      const isSelected = isInstructor && stu.id === currentStudent?.id;
                      return (
                        <li
                          key={stu.id}
                          onClick={() => isInstructor && setSelectedStudentId(stu.id)}
                          className={`rounded-2xl p-3.5 transition-colors ${
                            isMe || isSelected
                              ? 'clay-card-lavender border border-violet-300'
                              : 'bg-[#fdf9f6] border border-violet-100/80'
                          } ${isInstructor ? 'cursor-pointer hover:bg-violet-50' : ''}`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div>
                              <p className="text-sm font-extrabold text-indigo-950">
                                {stu.name}{' '}
                                {isMe && <span className="text-xs text-violet-700">(You)</span>}
                              </p>
                              <p className="text-[11px] font-semibold text-slate-500">
                                Level {stu.levelNumber} • {stu.level} • Lagging:{' '}
                                {stuDiag.weakestSubject}
                              </p>
                            </div>
                            <span className="font-mono text-sm font-black text-violet-800">
                              {stu.progress}%
                            </span>
                          </div>
                          <div className="mt-2">
                            <progress
                              className="clay-progress"
                              max={100}
                              value={stu.progress}
                              aria-label={`${stu.name} curriculum progress`}
                            />
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              </div>
            )}

            {/* ============================================================
                REVISION & PORTRAIT FLASHCARDS VIEW
                ============================================================ */}
            {activeNav === 'flashcards' && (
              <div ref={flashcardsSectionRef}>
                <FlashcardStudio
                  flashcards={lmsState.flashcards || []}
                  flashcardSet={lmsState.flashcardSet}
                  paperFilter={paperFilter}
                  topicFilter={topicFilter}
                  onSelectTopic={setTopicFilter}
                  {...(isInstructor && {
                    onUpdateSet: handleUpdateFlashcardSet,
                    onAddFlashcard: handleAddFlashcard,
                    onImportFlashcards: handleImportFlashcards,
                    onUpdateFlashcard: handleUpdateFlashcard,
                    onDeleteFlashcard: handleDeleteFlashcard,
                    onClearAllFlashcards: handleClearAllFlashcards,
                  })}
                />
              </div>
            )}

            {/* ============================================================
                QUIZZES OR MATERIALS & VIDEOS DEDICATED LANDING PAGES
                ============================================================ */}
            {(activeNav === 'quizzes' || activeNav === 'materials') && (
              <section
                aria-labelledby="lms-library-heading"
                className="clay-card min-w-0 p-5 sm:p-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 id="lms-library-heading" className="text-lg font-extrabold text-indigo-950">
                      {activeNav === 'quizzes'
                        ? `Timed Quizzes & Exam Tests (${paperFilter === 'All' ? 'Paper 1 & 2' : paperFilter})`
                        : `Interactive Flipbooks, PPTs & YouTube Videos (${paperFilter === 'All' ? 'Paper 1 & 2' : paperFilter})`}
                    </h3>
                    <p className="text-xs text-slate-500">
                      {activeNav === 'quizzes'
                        ? `${filteredContents.length} timed tests featuring Direct, Assertion & Reason, Match, Chronological, Order & Statement formats.`
                        : `${filteredContents.length} study resources — clickable PDF Flipbooks, Motion+Sound PPTs & YouTube lectures.`}
                    </p>
                  </div>

                  {isInstructor && (
                    <button
                      type="button"
                      onClick={() =>
                        setUploadModal({
                          open: true,
                          type: activeNav === 'quizzes' ? 'import' : 'material',
                        })
                      }
                      className="clay-pill-purple inline-flex items-center gap-1.5 px-4 py-2 text-xs font-extrabold cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      {activeNav === 'quizzes' ? 'Upload Excel / Word Test' : 'Upload PDF / PPT / Video'}
                    </button>
                  )}
                </div>

                {activeNav === 'quizzes' && (
                  <div className="mt-5">
                    <h4 className="mb-3 text-sm font-extrabold text-indigo-950">Choose a topic</h4>
                    <TopicGrid
                      kind="quiz"
                      topics={quizTopics}
                      total={quizTopics.reduce((sum, t) => sum + t.count, 0)}
                      selected={quizTopic}
                      onSelect={setTopicFilter}
                      onRevise={(name) => {
                        handleSelectNav('flashcards');
                        setTopicFilter(name);
                      }}
                    />
                  </div>
                )}

                {activeNav === 'materials' && (
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {CONTENT_FILTERS.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setContentFilter(f.id)}
                        className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                          contentFilter === f.id
                            ? 'clay-pill-purple text-white'
                            : 'bg-violet-50 text-indigo-900 hover:bg-violet-100'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                )}

                <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" role="list">
                  {filteredContents.map((item) => {
                    const badge = getContentBadgeStyle(item.type);
                    const Icon = badge.icon;
                    const prevQuiz = currentStudent?.quizResults?.[item.id];
                    const isCompleted = currentStudent?.completedIds?.includes(item.id);

                    return (
                      <li
                        key={item.id}
                        className="flex min-w-0 flex-col justify-between gap-3 rounded-2xl border border-violet-200/80 bg-[#fdf9f6] p-4 shadow-xs transition-all hover:-translate-y-0.5 hover:bg-violet-50/70 hover:shadow-md"
                      >
                        <div className="space-y-3">
                          <div className="flex items-start justify-between gap-2">
                            <div
                              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-white shadow-md"
                              style={{ background: badge.bg }}
                            >
                              <Icon className="h-5 w-5" aria-hidden="true" />
                            </div>

                            <div className="flex flex-wrap items-center justify-end gap-1.5">
                              <span className="rounded-full bg-violet-100 px-2.5 py-0.5 text-[11px] font-extrabold text-violet-800">
                                {item.paper}
                              </span>
                              <span className="rounded-full bg-white px-2.5 py-0.5 font-mono text-[11px] font-bold text-slate-600 border border-slate-200">
                                {item.duration}
                              </span>
                            </div>
                          </div>

                          <div>
                            <p className="text-[11px] font-extrabold uppercase tracking-wider text-violet-700">
                              {item.subject || item.module || item.type.toUpperCase()}
                            </p>
                            <h4 className="mt-1 line-clamp-2 text-sm font-extrabold leading-snug text-indigo-950">
                              {item.title}
                            </h4>
                            <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600">
                              {item.description}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            {item.type === 'quiz' && item.questions?.length ? (
                              <span className="rounded-full bg-amber-100/80 px-2.5 py-0.5 text-[10px] font-bold text-amber-900">
                                {item.questions.length} Qs • 6-Format Ready
                              </span>
                            ) : null}
                            {prevQuiz && (
                              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                                {prevQuiz.pct}% • Explain
                              </span>
                            )}
                            {!prevQuiz && isCompleted && (
                              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                                Done
                              </span>
                            )}
                            {item.isLocked && (
                              <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-[10px] font-bold text-rose-800">
                                Locked
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-violet-100 pt-3">
                          {isInstructor && item.type === 'quiz' && (
                            <div className="flex items-center gap-1">
                              <label className="visually-hidden" htmlFor={`timer-${item.id}`}>
                                Timer minutes for {item.title}
                              </label>
                              <input
                                id={`timer-${item.id}`}
                                type="number"
                                min={1}
                                max={180}
                                value={item.timerMinutes || 10}
                                onChange={(e) => handleUpdateQuizTimer(item.id, e.target.value)}
                                title="Quiz timer (minutes)"
                                className="clay-input min-h-8! w-14! rounded-full! py-1! px-2! text-center text-xs!"
                              />
                              <button
                                type="button"
                                onClick={() => handleToggleQuizLock(item.id)}
                                title={item.isLocked ? 'Release Quiz Now' : 'Lock Quiz'}
                                aria-label={item.isLocked ? 'Release Quiz Now' : 'Lock Quiz'}
                                className={`flex h-9 w-9 items-center justify-center rounded-full shadow-sm cursor-pointer ${
                                  item.isLocked
                                    ? 'bg-rose-100 text-rose-700'
                                    : 'bg-emerald-100 text-emerald-700'
                                }`}
                              >
                                {item.isLocked ? (
                                  <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                                ) : (
                                  <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
                                )}
                              </button>
                            </div>
                          )}

                          <div className="ms-auto flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleOpenContent(item)}
                              className="flex h-9 items-center gap-1.5 rounded-full bg-white px-3.5 text-xs font-extrabold text-violet-800 shadow-sm hover:bg-violet-100 cursor-pointer"
                            >
                              <Play className="h-3.5 w-3.5 fill-violet-700" aria-hidden="true" />
                              <span>
                                {item.type === 'quiz'
                                  ? prevQuiz
                                    ? 'Revise / Retake'
                                    : 'Take Test'
                                  : item.type === 'material'
                                  ? 'Flipbook'
                                  : item.type === 'ppt'
                                  ? 'Launch PPT'
                                  : 'Watch'}
                              </span>
                            </button>

                            {isInstructor && (
                              <button
                                type="button"
                                onClick={() => handleDeleteContent(item.id)}
                                aria-label={`Delete ${item.title}`}
                                className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-rose-600 shadow-sm hover:bg-rose-50 cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            )}
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}

            {/* Bottom Motion-Animated Notification Bar */}
            <LmsNotificationBar
              notifications={lmsState.notifications}
              onOpenDrawer={() => setNotifOpen(true)}
            />
          </div>
        </div>
      </div>

      {/* Professor Upload Studio Modal */}
      <LmsUploadModal
        open={uploadModal.open}
        initialType={uploadModal.type}
        onClose={() => setUploadModal({ open: false, type: 'quiz' })}
        onPublish={handlePublishContent}
      />

      {/* Quiz Player (with Timer, Release Gate & Post-Quiz Explanations) + Video Player */}
      <QuizPlayerModal
        item={activePlayerItem}
        previousResult={
          activePlayerItem ? currentStudent?.quizResults?.[activePlayerItem.id] : null
        }
        isInstructor={isInstructor}
        onClose={() => setActivePlayerItem(null)}
        onCompleteItem={handleCompleteItem}
        onJumpToFlashcards={() => handleSelectNav('flashcards')}
      />

      {/* Interactive Motion + Sound PPT Viewer */}
      <InteractivePptModal
        item={activePptItem}
        onClose={() => setActivePptItem(null)}
        onCompleteItem={handleCompleteItem}
      />

      {/* Interactive PDF Flipbook with Clickable Terms */}
      <InteractiveFlipbookModal
        item={activeFlipbookItem}
        onClose={() => setActiveFlipbookItem(null)}
        onCompleteItem={handleCompleteItem}
      />
    </div>
  );
}
