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
  Crown,
  Edit3,
  Home,
  Layers,
  LogOut,
  Menu,
  Search,
  Target,
  Upload,
  UserCheck,
  Video,
  X,
} from 'lucide-react';
import LmsCharts from './LmsCharts';
import LmsNotificationBar, { LmsNotificationDrawer } from './LmsNotificationBar';
import LmsUploadModal from './LmsUploadModal';
import QuizPlayerModal from './QuizPlayerModal';
import { DailyQuizModal, isDailyQuiz } from './DailyQuiz';
import FiftyMarkQuizModal, { isFiftyMarkQuiz } from './FiftyMarkQuizModal';
import QuizBrowser from './QuizBrowser';
import { CORE_TOPICS, LIT_TOPICS, PAPER1_TOPICS, quizFields, quizPlace } from './quizTopics';
import StudyBrowser from './StudyBrowser';
import { isPublished, placeItem, placementFields } from './syllabus';
import { compressImage } from '../utils/imageUpload';
import InteractivePptModal from './InteractivePptModal';
import InteractiveFlipbookModal from './InteractiveFlipbookModal';
import StudentOverviewLanding from './StudentOverviewLanding';
import AnalysisPortal from './AnalysisPortal';
import AdminPdfConverter from './AdminPdfConverter';
import DiagnosticPreTestModal from './DiagnosticPreTestModal';
import { computeLevelFromScore, diagnoseStudentSubjects } from './lmsData';

const SAMPLE_IDS = new Set([
  'quiz-1', 'quiz-p1', 'ppt-1', 'mat-1', 'vid-1', 'mat-p1', 'vid-p1',
  'fc-1', 'fc-2', 'fc-3', 'fc-4', 'fc-5', 'fc-6',
]);

const SIDEBAR_ITEMS = [
  { id: 'dashboard', label: 'Overview', short: 'Home', icon: Home },
  { id: 'paper1', label: 'Paper 1', icon: BookOpen },
  { id: 'paper2', label: 'Paper 2', icon: BookOpen },
  { id: 'quizzes', label: 'Quizzes', icon: ClipboardCheck },
  { id: 'flashcards', label: 'Flashcards', short: 'Cards', icon: Layers },
  { id: 'analysis', label: 'Analysis', short: 'Progress', icon: BarChart3 },
];


// Which kinds of content each study page shows
const STUDY_TABS = {
  paper1: { paper: 'Paper 1', sections: ['materials', 'videos'] },
  paper2: { paper: 'Paper 2', sections: ['materials', 'videos'] },
  flashcards: { sections: ['flashcards'] },
};

const UPLOAD_TYPES_FOR = {
  quizzes: ['quiz', 'import'],
  materials: ['material', 'ppt'],
  videos: ['video'],
};

const START_VIEW = { nav: 'dashboard', paper: 'Paper 2', unitId: '', subtopic: null, section: 'quizzes', qTopic: '', qFolder: '', qKind: 'quizzes', open: null };

function sectionFor(item) {
  if (item.type === 'quiz') return 'quizzes';
  if (item.type === 'video') return 'videos';
  return 'materials';
}

const PHOTO_KEY = (email) => `mizpah_lms_photo_${(email || '').toLowerCase()}`;

function getGreeting() {
  const hr = new Date().getHours();
  if (hr < 12) return 'Good Morning';
  if (hr < 17) return 'Good Afternoon';
  return 'Good Evening';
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
  // Where the person is in the portal. Every change is a browser history entry, so Back stays in the portal.
  const [view, setView] = useState(() => window.history.state?.lmsView || START_VIEW);
  const viewRef = useRef(view);
  viewRef.current = view;
  const activeNav = view.nav;
  const [searchQuery, setSearchQuery] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [preTestOpen, setPreTestOpen] = useState(false);
  const [folderPaper, setFolderPaper] = useState('Paper 2');
  const [folderTarget, setFolderTarget] = useState('new');
  const [folderName, setFolderName] = useState('');
  const [uploadModal, setUploadModal] = useState({ open: false, type: 'quiz', placement: null, allowedTypes: null, editQuiz: null });
  const [photo, setPhoto] = useState(() => {
    try {
      return localStorage.getItem(PHOTO_KEY(user.email)) || '';
    } catch {
      return '';
    }
  });
  const [photoError, setPhotoError] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState(
    lmsState.students[0]?.id || ''
  );
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const mobileDrawerRef = useRef(null);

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

  const cleanContents = useMemo(
    () => (lmsState.contents || []).filter((c) => !SAMPLE_IDS.has(c.id)),
    [lmsState.contents]
  );

  const cleanFlashcards = useMemo(
    () => (lmsState.flashcards || []).filter((c) => !SAMPLE_IDS.has(c.id)),
    [lmsState.flashcards]
  );

  const goTo = (patch, { replace = false } = {}) => {
    const next = { ...viewRef.current, ...patch };
    const state = { ...(window.history.state || {}), lmsView: next };
    if (replace) window.history.replaceState(state, '');
    else window.history.pushState(state, '');
    viewRef.current = next;
    setView(next);
  };

  useEffect(() => {
    window.history.replaceState({ ...(window.history.state || {}), lmsView: viewRef.current }, '');
    const onPop = (e) => setView(e.state?.lmsView || START_VIEW);
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const handleSelectNav = (navId, nextPaper) => {
    setMobileSidebarOpen(false);
    const preset = STUDY_TABS[navId];
    const paper =
      preset?.paper || (nextPaper === 'Paper 1' || nextPaper === 'Paper 2' ? nextPaper : viewRef.current.paper);
    goTo({ nav: navId, paper, unitId: '', subtopic: null, section: preset?.sections[0] || 'quizzes', qTopic: '', qFolder: '', open: null });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Opened content is part of the history too, so Back closes it
  const openItemId = view.open;
  const liveOpenItem = lmsState.contents.find((c) => c.id === openItemId) || null;
  const quizSnapshot = useRef(null);
  if (!liveOpenItem || liveOpenItem.type !== 'quiz') quizSnapshot.current = null;
  else if (quizSnapshot.current?.id !== liveOpenItem.id) quizSnapshot.current = liveOpenItem;
  const openQuiz = liveOpenItem?.type === 'quiz' ? quizSnapshot.current : null;
  const activeDailyItem = isDailyQuiz(openQuiz) ? openQuiz : null;
  const activeFiftyItem = openQuiz && !activeDailyItem && isFiftyMarkQuiz(openQuiz) ? openQuiz : null;
  const activePlayerItem =
    openQuiz && !activeDailyItem && !activeFiftyItem
      ? openQuiz
      : liveOpenItem?.type === 'video'
        ? liveOpenItem
        : null;
  const activePptItem = liveOpenItem?.type === 'ppt' ? liveOpenItem : null;
  const activeFlipbookItem = liveOpenItem?.type === 'material' ? liveOpenItem : null;

  const closeContent = () => {
    if (window.history.state?.lmsView?.open) window.history.back();
    else goTo({ open: null }, { replace: true });
  };

  const handlePhotoChange = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setPhotoError('');
    try {
      const dataUrl = await compressImage(file, 320, 0.85);
      localStorage.setItem(PHOTO_KEY(user.email), dataUrl);
      setPhoto(dataUrl);
    } catch (err) {
      setPhotoError(err?.message || 'That photo could not be used.');
    }
  };

  const videoCount = lmsState.contents.filter((c) => c.type === 'video').length;
  const docCount = lmsState.contents.filter((c) => c.type === 'material' || c.type === 'ppt').length;
  const pendingCount = lmsState.pendingStudents?.length || 0;

  const avgCohortScore = useMemo(() => {
    if (!lmsState.students.length) return 0;
    return Math.round(
      lmsState.students.reduce((acc, s) => acc + s.avgScore, 0) / lmsState.students.length
    );
  }, [lmsState.students]);

  const handleMoveContent = (itemId, place) => {
    onUpdateState((prev) => ({
      ...prev,
      contents: prev.contents.map((c) => (c.id === itemId ? { ...c, ...placementFields(place) } : c)),
    }));
  };

  const handleCreateCustomFolder = (e) => {
    e.preventDefault();
    const trimmed = folderName.trim();
    if (!trimmed) return;
    const isMainTopic = folderTarget === 'new';
    const newFolder = {
      id: `cf-${Date.now().toString(36)}`,
      paper: folderPaper,
      isMainTopic,
      topicId: isMainTopic ? '' : folderTarget,
      name: trimmed,
    };
    onUpdateState((prev) => ({
      ...prev,
      customFolders: [...(prev.customFolders || []), newFolder],
    }));
    setFolderName('');
  };

  const handleDeleteCustomFolder = (folderId) => {
    onUpdateState((prev) => ({
      ...prev,
      customFolders: (prev.customFolders || []).filter((f) => f.id !== folderId),
    }));
  };

  const handleMoveQuizFolder = (quizId, { topic, folder }) => {
    onUpdateState((prev) => ({
      ...prev,
      contents: prev.contents.map((c) =>
        c.id === quizId ? { ...c, ...quizFields({ topic, folder }) } : c
      ),
    }));
  };

  const handleUpdateTimetable = (nextTimetable) => {
    onUpdateState((prev) => ({
      ...prev,
      timetable: nextTimetable,
    }));
  };

  const handleMarkTimetableSeen = (itemId) => {
    if (isInstructor || !itemId) return;
    onUpdateState((prev) => {
      const targetEmail = (currentStudent?.email || user.email).toLowerCase();
      const existing = prev.students.find((s) => s.email.toLowerCase() === targetEmail);
      const baseStudent = existing || currentStudent || user;
      const nextSeen = { ...(baseStudent.timetableSeenAt || {}), [itemId]: new Date().toISOString() };
      const updated = { ...baseStudent, timetableSeenAt: nextSeen };
      const nextStudents = existing
        ? prev.students.map((s) => (s.email.toLowerCase() === targetEmail ? updated : s))
        : [updated, ...prev.students];
      return { ...prev, students: nextStudents };
    });
  };

  const canTakeFullQuiz = useMemo(() => {
    if (isInstructor) return true;
    const emailKey = (currentStudent?.email || user?.email || '').toLowerCase();
    const override = (lmsState.fullQuizAccessMap || {})[emailKey];
    if (override === 'allowed') return true;
    if (override === 'blocked') return false;
    const completed = new Set(currentStudent?.completedIds || []);
    return (lmsState.contents || []).some(
      (c) => c.type === 'quiz' && c.isWeeklyQuiz && completed.has(c.id)
    );
  }, [isInstructor, currentStudent, user?.email, lmsState.fullQuizAccessMap, lmsState.contents]);

  const handleSetFullQuizAccess = (studentEmail, mode) => {
    const key = (studentEmail || '').toLowerCase();
    if (!key) return;
    onUpdateState((prev) => ({
      ...prev,
      fullQuizAccessMap: {
        ...(prev.fullQuizAccessMap || {}),
        [key]: mode,
      },
    }));
  };

  const handleCompletePreTest = (result) => {
    if (isInstructor) return;
    const monthKey = new Date().toISOString().slice(0, 7);
    onUpdateState((prev) => {
      const targetEmail = (currentStudent?.email || user.email).toLowerCase();
      const existing = prev.students.find((s) => s.email.toLowerCase() === targetEmail);
      const baseStudent = existing || currentStudent || user;
      const updatedStudent = {
        ...baseStudent,
        preTestBaseline: result,
        subjectScores: { ...(baseStudent.subjectScores || {}), ...result.subjectScores },
        avgScore: baseStudent.avgScore || result.pct,
        monthlyProgress: {
          ...(baseStudent.monthlyProgress || {}),
          [monthKey]: result.pct,
        },
      };
      const nextStudents = existing
        ? prev.students.map((s) => (s.email.toLowerCase() === targetEmail ? updatedStudent : s))
        : [updatedStudent, ...prev.students];
      return { ...prev, students: nextStudents };
    });
  };

  const handleOpenContent = (item) => {
    if (!isInstructor && item?.type === 'quiz' && (item.isFullQuiz || Number(item.quizMarks) >= 100) && !canTakeFullQuiz) {
      window.alert('Full Quiz Locked: Complete a Weekly Quiz first, or ask your Professor/Admin to grant Full Quiz access.');
      return;
    }
    goTo({ open: item.id });
  };

  const handleSetQuizLayout = (quizId, examLayout) => {
    onUpdateState((prev) => ({
      ...prev,
      contents: prev.contents.map((c) => (c.id === quizId ? { ...c, examLayout } : c)),
    }));
  };

  const handleSetPageEffect = (itemId, pageEffect) => {
    onUpdateState((prev) => ({
      ...prev,
      contents: prev.contents.map((c) => (c.id === itemId ? { ...c, pageEffect } : c)),
    }));
  };

  // A notification opens the quiz, flipbook, video or flashcards it is about
  const handleOpenNotification = (n) => {
    setNotifOpen(false);
    onUpdateState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((x) => (x.id === n.id ? { ...x, unread: false } : x)),
    }));
    const quoted = (n.message || '').match(/"([^"]+)"/)?.[1];
    const item =
      (n.target?.type === 'content' && lmsState.contents.find((c) => c.id === n.target.id)) ||
      (quoted && lmsState.contents.find((c) => c.title === quoted)) ||
      null;
    if (item) {
      if (item.type === 'quiz') {
        const qp = quizPlace(item);
        goTo({ nav: 'quizzes', qTopic: qp.topic, qFolder: qp.folder, qKind: isDailyQuiz(item) ? 'twenty' : 'quizzes', open: item.id });
        return;
      }
      const place = placeItem(item);
      const nav = place.paper === 'Paper 1' ? 'paper1' : 'paper2';
      goTo({ nav, paper: place.paper, unitId: place.unitId, subtopic: place.subtopic, section: sectionFor(item), open: item.id });
      return;
    }
    if (n.target?.type === 'flashcards' || n.kind === 'flashcard') {
      const t = n.target || {};
      goTo({
        nav: 'flashcards',
        paper: t.paper || viewRef.current.paper,
        unitId: t.unitId || '',
        subtopic: t.unitId ? t.subtopic || '' : null,
        section: 'flashcards',
        open: null,
      });
    }
  };

  const handlePublishContent = (newItem) => {
    onUpdateState((prev) => {
      const exists = (prev.contents || []).some((c) => c.id === newItem.id);
      if (exists) {
        return {
          ...prev,
          contents: prev.contents.map((c) => (c.id === newItem.id ? newItem : c)),
        };
      }
      const newNotif = {
        id: `notif-${Date.now()}`,
        title: `New ${newItem.paper} ${newItem.type.toUpperCase()}`,
        message: `${user.name} published "${newItem.title}" to Student Portal.`,
        time: 'Just now',
        kind: newItem.type,
        target: { type: 'content', id: newItem.id },
        unread: true,
      };
      return {
        ...prev,
        contents: [newItem, ...prev.contents],
        notifications: [newNotif, ...prev.notifications],
      };
    });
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

      const correctCount =
        quizPct !== null && quizPct !== undefined
          ? Math.round(((item.questions?.length || 1) * quizPct) / 100)
          : 0;
      const newHistoryEntry =
        quizPct !== null && quizPct !== undefined
          ? [
              {
                itemId: item.id,
                title: item.title,
                subject: item.subject || 'Paper 2',
                pct: quizPct,
                correctCount,
                totalQuestions: item.questions?.length || 1,
                is20Mark:
                  isDailyQuiz(item) ||
                  (item.questions?.length || 0) === 20 ||
                  /20[-\s]?mark/i.test(item.title || ''),
                dateIso: new Date().toISOString().slice(0, 10),
              },
              ...(baseStudent.quizHistory || []),
            ].slice(0, 100)
          : baseStudent.quizHistory || [];

      const monthKey = new Date().toISOString().slice(0, 7);
      const updatedStudent = {
        ...baseStudent,
        progress: newProgress,
        avgScore: newAvgScore,
        level,
        levelNumber,
        completedIds: Array.from(completedSet),
        subjectScores: nextSubjectScores,
        monthlyProgress:
          quizPct !== null && quizPct !== undefined
            ? { ...(baseStudent.monthlyProgress || {}), [monthKey]: newAvgScore }
            : baseStudent.monthlyProgress || {},
        quizHistory: newHistoryEntry,
        quizResults:
          quizPct !== null && quizPct !== undefined
            ? {
                ...(baseStudent.quizResults || {}),
                [item.id]: {
                  pct: quizPct,
                  score: quizPct,
                  correctCount,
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

  const handlePublishFlashcards = (ids) => {
    if (!ids.length) return;
    const idSet = new Set(ids);
    onUpdateState((prev) => {
      const published = (prev.flashcards || []).filter((c) => idSet.has(c.id));
      const topic = published[0]?.subtopic || published[0]?.subject || 'revision';
      return {
        ...prev,
        flashcards: (prev.flashcards || []).map((c) => (idSet.has(c.id) ? { ...c, published: true } : c)),
        notifications: [
          {
            id: `notif-${Date.now()}`,
            title: 'New Flashcards Published',
            message: `${published.length} new flashcard${published.length === 1 ? '' : 's'} for ${topic}.`,
            target: published[0]
              ? { type: 'flashcards', ...(({ paper, unitId, subtopic }) => ({ paper, unitId: unitId === 'other' ? '' : unitId, subtopic }))(placeItem(published[0])) }
              : undefined,
            time: 'Just now',
            kind: 'flashcard',
            unread: true,
          },
          ...prev.notifications,
        ],
      };
    });
  };

  const handleAddFlashcard = (newCard) => {
    onUpdateState((prev) => ({
      ...prev,
      flashcards: [newCard, ...(prev.flashcards || [])],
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
          <div className="h-18 w-18 overflow-hidden rounded-full border-4 border-white/60 bg-white shadow-lg">
            <img
              src={isInstructor ? './lms-avatar.jpg' : photo || './lms-student-placeholder.svg'}
              alt={isInstructor || photo ? user.name : 'No photo yet'}
              className="h-full w-full object-cover"
            />
          </div>
          {!isInstructor && (
            <label className="mt-2 cursor-pointer rounded-full bg-white/20 px-3 py-1 text-[11px] font-bold text-white hover:bg-white/30">
              {photo ? 'Change photo' : 'Upload your photo'}
              <input type="file" accept="image/*" onChange={handlePhotoChange} className="visually-hidden" />
            </label>
          )}
          {photoError && <p role="alert" className="mt-1 text-[11px] font-bold text-rose-100">{photoError}</p>}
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
            {isInstructor ? 'Student approvals' : `${currentStudent?.level || 'Proficient'} Tier`}
          </p>
          <p className="mt-1 text-[11px] leading-snug text-slate-600">
            {isInstructor
              ? `${pendingCount} pending student approval${pendingCount === 1 ? '' : 's'}`
              : `Focus: ${diagnosis.weakestSubject}`}
          </p>
        </div>

        {isInstructor && (
          <button
            type="button"
            onClick={onBackToPortfolio}
            className="flex min-h-10 w-full items-center justify-center gap-2 rounded-2xl bg-white/15 px-3 py-2 text-xs font-bold text-white hover:bg-white/25 cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Portfolio</span>
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="lms-canvas">
      <div>
        <div className="grid min-h-dvh lg:grid-cols-[250px_minmax(0,1fr)]">
          <aside className="clay-sidebar sticky top-0 hidden h-dvh overflow-y-auto rounded-none! lg:block">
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

          <div className="min-w-0 space-y-5 px-4 pt-4 pb-28 sm:px-8 sm:py-7 lg:pb-7">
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
                  <h1 className="text-xl font-extrabold tracking-tight text-indigo-950 sm:text-2xl">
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
                  <span className="sm:hidden">Sign out</span>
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
                    onOpen={handleOpenNotification}
                  />
                </AnimatePresence>
              </div>
            </header>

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
                  timetable={lmsState.timetable || []}
                  contents={cleanContents}
                  onUpdateTimetable={handleUpdateTimetable}
                  onOpenContent={handleOpenContent}
                  onMarkTimetableSeen={handleMarkTimetableSeen}
                  onNavigateWeeklyTier={(tier) =>
                    goTo({
                      nav: 'quizzes',
                      qKind: tier === '20' ? 'twenty' : tier === '150' ? '150' : '50',
                    })
                  }
                />

                {/* Admin-Only Full Quiz Access Control & 3-Hour Temporary PDF Converter */}
                {isInstructor && (
                  <>
                    <section aria-labelledby="full-quiz-access-heading" className="clay-card p-5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h3 id="full-quiz-access-heading" className="text-base font-extrabold text-indigo-950">
                            Full Quiz Access Control (100 / 150 Marks)
                          </h3>
                          <p className="text-xs text-slate-600">
                            Students unlock Full Quizzes after completing a Weekly Quiz, or you can manually Allow / Block each student below.
                          </p>
                        </div>
                      </div>
                      {lmsState.students.length === 0 ? (
                        <p className="text-xs text-slate-500">No active students in the roster yet.</p>
                      ) : (
                        <ul className="grid gap-2.5 sm:grid-cols-2" role="list">
                          {lmsState.students.map((s) => {
                            const emailKey = (s.email || '').toLowerCase();
                            const mode = (lmsState.fullQuizAccessMap || {})[emailKey] || 'auto';
                            return (
                              <li
                                key={s.id || emailKey}
                                className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-violet-100 bg-white p-3 text-xs"
                              >
                                <div className="min-w-0">
                                  <p className="truncate font-extrabold text-indigo-950">{s.name}</p>
                                  <p className="truncate text-[11px] text-slate-500">{s.email}</p>
                                </div>
                                <select
                                  aria-label={`Full quiz access for ${s.name}`}
                                  value={mode}
                                  onChange={(e) => handleSetFullQuizAccess(s.email, e.target.value)}
                                  className="clay-input min-h-9! w-auto! rounded-full! py-1! text-xs!"
                                >
                                  <option value="auto">Auto (After Weekly Quiz)</option>
                                  <option value="allowed">Allow Full Quiz</option>
                                  <option value="blocked">Block Full Quiz</option>
                                </select>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </section>

                    <AdminPdfConverter />

                    {/* Admin Create Folder (Auto-Synced to Quiz Dropdowns) */}
                    <section aria-labelledby="create-folder-heading" className="clay-card p-5 space-y-3">
                      <div>
                        <p className="font-mono text-[11px] font-extrabold uppercase tracking-wider text-violet-700">
                          Admin Overview • Auto-Added to Dropdowns
                        </p>
                        <h3 id="create-folder-heading" className="text-base font-extrabold text-indigo-950">
                          Create Folder / Sub-topic
                        </h3>
                        <p className="text-xs text-slate-600">
                          Any folder created here is automatically added to the Paper 1 / Paper 2 quiz dropdowns and Quizzes browser.
                        </p>
                      </div>

                      <form onSubmit={handleCreateCustomFolder} className="grid gap-2.5 sm:grid-cols-4">
                        <select
                          aria-label="Folder Paper"
                          value={folderPaper}
                          onChange={(e) => {
                            setFolderPaper(e.target.value);
                            setFolderTarget('new');
                          }}
                          className="clay-input min-h-10! py-1.5! text-xs!"
                        >
                          <option value="Paper 1">Paper 1</option>
                          <option value="Paper 2">Paper 2</option>
                        </select>

                        <select
                          aria-label="Parent Topic"
                          value={folderTarget}
                          onChange={(e) => setFolderTarget(e.target.value)}
                          className="clay-input min-h-10! py-1.5! text-xs!"
                        >
                          <option value="new">Create as New Main Topic</option>
                          {(folderPaper === 'Paper 1' ? PAPER1_TOPICS : [...LIT_TOPICS, ...CORE_TOPICS]).map((t) => (
                            <option key={t.id} value={t.id}>
                              Inside: {t.short || t.label}
                            </option>
                          ))}
                        </select>

                        <input
                          type="text"
                          required
                          value={folderName}
                          onChange={(e) => setFolderName(e.target.value)}
                          placeholder="Folder or sub-topic name..."
                          className="clay-input min-h-10! py-1.5! text-xs!"
                        />

                        <button type="submit" className="clay-pill-purple px-4 py-2 text-xs font-extrabold cursor-pointer">
                          + Create Folder
                        </button>
                      </form>

                      {(lmsState.customFolders || []).length > 0 && (
                        <ul className="flex flex-wrap gap-2 pt-1" role="list">
                          {(lmsState.customFolders || []).map((cf) => (
                            <li
                              key={cf.id}
                              className="inline-flex items-center gap-1.5 rounded-full border border-violet-200 bg-violet-50 px-3 py-1 text-xs font-bold text-indigo-950"
                            >
                              <span>
                                {cf.paper} • {cf.isMainTopic ? 'Topic' : 'Sub-topic'}: {cf.name}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleDeleteCustomFolder(cf.id)}
                                aria-label={`Remove folder ${cf.name}`}
                                className="rounded-full p-0.5 text-rose-700 hover:bg-rose-100 cursor-pointer"
                              >
                                <X className="h-3 w-3" aria-hidden="true" />
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </section>
                  </>
                )}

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
                ANALYSIS VIEW (Simplified: Daily, Weekly, Subject-Wise, Motivation)
                ============================================================ */}
            {activeNav === 'analysis' && (
              <AnalysisPortal
                currentStudent={currentStudent}
                students={lmsState.students}
                weeklyActivity={lmsState.weeklyActivity}
                diagnosis={diagnosis}
                isInstructor={isInstructor}
                onSelectStudentId={setSelectedStudentId}
                onJumpToPractice={(paper) => handleSelectNav('flashcards', paper)}
                onStartPreTest={() => setPreTestOpen(true)}
              />
            )}

            {/* ============================================================
                STUDY BY TOPIC: Paper -> unit -> subtopic -> Quizzes / Materials / Videos / Flashcards
                ============================================================ */}
            {activeNav === 'quizzes' && (
              <QuizBrowser
                view={view}
                onChange={(patch) => goTo(patch)}
                contents={cleanContents}
                customFolders={lmsState.customFolders || []}
                isInstructor={isInstructor}
                currentStudent={currentStudent}
                canTakeFullQuiz={canTakeFullQuiz}
                searchQuery={searchQuery}
                onOpenContent={handleOpenContent}
                onDeleteContent={handleDeleteContent}
                onEditQuiz={(quizItem) =>
                  setUploadModal({
                    open: true,
                    type: 'quiz',
                    placement: null,
                    allowedTypes: UPLOAD_TYPES_FOR.quizzes,
                    daily: Boolean(quizItem.daily),
                    quizPlace: quizPlace(quizItem),
                    editQuiz: quizItem,
                  })
                }
                onMoveQuizFolder={handleMoveQuizFolder}
                onToggleQuizLock={handleToggleQuizLock}
                onUpdateQuizTimer={handleUpdateQuizTimer}
                onSetQuizLayout={handleSetQuizLayout}
                onUpload={({ topic, folder, twenty }) =>
                  setUploadModal({
                    open: true,
                    type: 'quiz',
                    placement: null,
                    allowedTypes: UPLOAD_TYPES_FOR.quizzes,
                    daily: twenty,
                    quizPlace: { topic, folder },
                    editQuiz: null,
                  })
                }
              />
            )}

            {STUDY_TABS[activeNav] && (
              <StudyBrowser
                paper={view.paper}
                unitId={view.unitId}
                subtopic={view.subtopic}
                section={STUDY_TABS[activeNav].sections.includes(view.section) ? view.section : STUDY_TABS[activeNav].sections[0]}
                sections={STUDY_TABS[activeNav].sections}
                lockPaper={Boolean(STUDY_TABS[activeNav].paper)}
                onChange={(patch) => goTo(patch)}
                contents={cleanContents}
                flashcards={cleanFlashcards}
                isInstructor={isInstructor}
                currentStudent={currentStudent}
                searchQuery={searchQuery}
                onOpenContent={handleOpenContent}
                onDeleteContent={handleDeleteContent}
                onToggleQuizLock={handleToggleQuizLock}
                onUpdateQuizTimer={handleUpdateQuizTimer}
                onMoveContent={handleMoveContent}
                onSetQuizLayout={handleSetQuizLayout}
                onUpload={(section, placement) =>
                  setUploadModal({ open: true, type: UPLOAD_TYPES_FOR[section][0], placement, allowedTypes: UPLOAD_TYPES_FOR[section] })
                }
                flashcardHandlers={
                  isInstructor
                    ? {
                        onAdd: handleAddFlashcard,
                        onImport: handleImportFlashcards,
                        onUpdate: handleUpdateFlashcard,
                        onDelete: handleDeleteFlashcard,
                        onPublish: handlePublishFlashcards,
                      }
                    : null
                }
              />
            )}

            {/* Bottom Motion-Animated Notification Bar (phones use the bell instead) */}
            <div className="hidden sm:block">
              <LmsNotificationBar
                notifications={lmsState.notifications}
                onOpenDrawer={() => setNotifOpen(true)}
                onOpenItem={handleOpenNotification}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Professor Upload Studio Modal */}
      {/* Phone: the main sections stay one tap away at the bottom of the screen */}
      <nav aria-label="Portal sections" className="lms-bottom-nav lg:hidden">
        {SIDEBAR_ITEMS.map((tab) => {
          const Icon = tab.icon;
          const active = activeNav === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              aria-current={active ? 'page' : undefined}
              onClick={() => handleSelectNav(tab.id)}
              className={active ? 'is-active' : ''}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              <span>{tab.short || tab.label}</span>
            </button>
          );
        })}
      </nav>

      <LmsUploadModal
        open={uploadModal.open}
        initialType={uploadModal.type}
        initialPlacement={uploadModal.placement}
        allowedTypes={uploadModal.allowedTypes}
        initialDaily={Boolean(uploadModal.daily)}
        initialQuizPlace={uploadModal.quizPlace}
        initialEditQuiz={uploadModal.editQuiz}
        customFolders={lmsState.customFolders || []}
        onClose={() => setUploadModal({ open: false, type: 'quiz', placement: null, allowedTypes: null, daily: false, editQuiz: null })}
        onPublish={handlePublishContent}
      />

      <DiagnosticPreTestModal
        open={preTestOpen}
        onClose={() => setPreTestOpen(false)}
        onCompletePreTest={handleCompletePreTest}
      />

      <DailyQuizModal
        item={activeDailyItem}
        previousResult={activeDailyItem && !isInstructor ? currentStudent?.quizResults?.[activeDailyItem.id] : null}
        isInstructor={isInstructor}
        onClose={closeContent}
        onCompleteItem={handleCompleteItem}
      />

      <FiftyMarkQuizModal
        item={activeFiftyItem}
        previousResult={activeFiftyItem && !isInstructor ? currentStudent?.quizResults?.[activeFiftyItem.id] : null}
        isInstructor={isInstructor}
        onClose={closeContent}
        onCompleteItem={handleCompleteItem}
      />

      {/* Quiz Player (with Timer, Release Gate & Post-Quiz Explanations) + Video Player */}
      <QuizPlayerModal
        item={activePlayerItem}
        previousResult={
          activePlayerItem && !isInstructor ? currentStudent?.quizResults?.[activePlayerItem.id] : null
        }
        isInstructor={isInstructor}
        candidate={{ name: currentStudent?.name || user.name, photo: isInstructor ? '' : photo }}
        onClose={closeContent}
        onCompleteItem={handleCompleteItem}
        onJumpToFlashcards={(quiz) => handleSelectNav('flashcards', quiz?.paper)}
      />

      {/* Interactive Motion + Sound PPT Viewer */}
      <InteractivePptModal
        item={activePptItem}
        onClose={closeContent}
        onCompleteItem={handleCompleteItem}
      />

      {/* Interactive PDF Flipbook with Clickable Terms & Student Annotations */}
      <InteractiveFlipbookModal
        item={activeFlipbookItem}
        studentKey={currentStudent?.id || user?.email || 'guest'}
        isInstructor={isInstructor}
        onChangeEffect={isInstructor ? handleSetPageEffect : undefined}
        onClose={closeContent}
        onCompleteItem={handleCompleteItem}
      />
    </div>
  );
}
