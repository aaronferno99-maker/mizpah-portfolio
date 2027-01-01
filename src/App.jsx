import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { ArrowLeft, Edit3 } from 'lucide-react';
import Navbar from './components/Navbar';
import HomePage from './home/HomePage';
import PrintCv from './home/PrintCv';
import ProfileSection from './components/ProfileSection';
import PublicationsSection from './components/PublicationsSection';
import ProjectsAndCredentialsSection from './components/ProjectsAndCredentialsSection';
import ContactSection from './components/ContactSection';
import BlogPage from './components/BlogPage';
import BlogEditorModal from './components/BlogEditorModal';
import PortfolioEditorModal from './components/PortfolioEditorModal';
import ClientLogin from './components/ClientLogin';
import ClientEditBar from './components/ClientEditBar';
import VisitorCount from './components/VisitorCount';
import WhatsAppAgentWidget from './components/WhatsAppAgentWidget';
import { AddDeviceDialog } from './components/TwoStepCheck';
import LmsLogin from './lms/LmsLogin';
import LmsDashboard from './lms/LmsDashboard';
import ProfessorSetup from './lms/ProfessorSetup';
import ResetPassword from './lms/ResetPassword';
import { readResetLink } from './lms/passwordReset';
import { INITIAL_LMS_DATA } from './lms/lmsData';
import { quizAccessByStudentId } from './lms/quizAccess';
import { moveStudyFilesToPrivate } from './lms/studyFiles';
import { EMPTY_LOCAL, mergeLmsState, splitLmsState } from './lms/lmsState';
import {
  listStudents,
  loadProgress,
  pickProgress,
  restoreUser,
  reviewStudent,
  saveOwnProgress,
  withSavedProgress,
  signOut,
} from './lms/lmsApi';
import { useSharedContent } from './useSharedContent';
import { useVisitorCount } from './visitorCount';
import { SITE_URL, pageMeta, postSlug, readRoute, routePath } from './site';
import { INITIAL_BLOG_DATA } from './data/blogData';
import * as defaultCvData from './data/cvData';

const LMS_LOCAL_KEY = 'mizpah_lms_local_v1';

// Where earlier versions of this site kept edits, in the browser only
const EARLIER_KEYS = {
  portfolio: 'mizpah_portfolio_data_v1',
  blog: 'mizpah_blog_data_v4',
  lms: 'mizpah_lms_state_v3',
};
const EARLIER_DONE_KEY = 'mizpah_earlier_edits_done';

const DEFAULT_PORTFOLIO = {
  profile: defaultCvData.profile,
  education: defaultCvData.education,
  qualifyingExams: defaultCvData.qualifyingExams,
  experience: defaultCvData.experience,
  journalArticles: defaultCvData.journalArticles,
  proceedingsChapters: defaultCvData.proceedingsChapters,
  icssrAndCreative: defaultCvData.icssrAndCreative,
  papersPresented: defaultCvData.papersPresented,
  talksAndProjects: defaultCvData.talksAndProjects,
  certifications: defaultCvData.certifications,
  fdps: defaultCvData.fdps,
  workshops: defaultCvData.workshops,
  conferencesAttended: defaultCvData.conferencesAttended,
  seminarsAttended: defaultCvData.seminarsAttended,
  awards: defaultCvData.awards,
  extraHonors: defaultCvData.extraHonors,
  positionsAndMemberships: defaultCvData.positionsAndMemberships,
  references: defaultCvData.references,
};

const DEFAULT_LMS = {
  contents: INITIAL_LMS_DATA.contents,
  flashcards: INITIAL_LMS_DATA.flashcards,
  weeklyActivity: INITIAL_LMS_DATA.weeklyActivity,
  notifications: INITIAL_LMS_DATA.notifications,
};

function sameEmail(a, b) {
  return (a?.email || '').toLowerCase() === (b?.email || '').toLowerCase();
}

function readJson(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Ignore storage quota errors
  }
}

function loadLmsLocal() {
  const saved = readJson(LMS_LOCAL_KEY);
  if (saved) return { ...EMPTY_LOCAL, ...saved };
  return { ...EMPTY_LOCAL, students: readJson(EARLIER_KEYS.lms)?.students || [] };
}

// Phone numbers, addresses and date of birth were removed from the site; keep old copies from bringing them back
function withoutPrivateDetails({ profile, references, ...rest }) {
  const { mobile: _mobile, address: _address, dob: _dob, ...publicProfile } = profile;
  return {
    profile: publicProfile,
    ...rest,
    references: (references || []).map(({ mobile: _refMobile, ...referee }) => ({
      ...referee,
      institution: (referee.institution || '').replace(/, Abishekapatti| – \d{3} \d{3}/g, ''),
    })),
  };
}

// Edits made in this browser before the site saved them to the database
function findEarlierEdits() {
  if (readJson(EARLIER_DONE_KEY)) return null;
  const differs = (value, original) => JSON.stringify(value) !== JSON.stringify(original);
  const hasNewItems = (items, originals) =>
    items.some((item) => !originals.some((original) => !differs(item, original)));
  const withOriginals = (items, originals) => [
    ...items,
    ...originals.filter((original) => !items.some((item) => item.id === original.id)),
  ];
  const found = {};
  const storedPortfolio = readJson(EARLIER_KEYS.portfolio);
  const portfolio = storedPortfolio?.profile && withoutPrivateDetails(storedPortfolio);
  if (portfolio?.journalArticles && differs(portfolio, DEFAULT_PORTFOLIO)) {
    found.portfolio = portfolio;
  }
  const blog = readJson(EARLIER_KEYS.blog);
  if (Array.isArray(blog?.posts) && differs(blog, INITIAL_BLOG_DATA)) found.blog = blog;
  const lms = readJson(EARLIER_KEYS.lms);
  if (
    Array.isArray(lms?.contents) &&
    Array.isArray(lms.flashcards) &&
    // Only new or changed items count, so old test deletions can't remove quizzes for everyone
    (hasNewItems(lms.contents, DEFAULT_LMS.contents) ||
      hasNewItems(lms.flashcards, DEFAULT_LMS.flashcards))
  ) {
    found.lms = {
      // Files picked in an earlier version were never uploaded, so their links no longer open
      contents: withOriginals(lms.contents, DEFAULT_LMS.contents).map((item) =>
        item.previewUrl?.startsWith('blob:') ? { ...item, previewUrl: undefined } : item
      ),
      flashcards: withOriginals(lms.flashcards, DEFAULT_LMS.flashcards),
    };
  }
  return Object.keys(found).length ? found : null;
}

const SETUP_HASH = '#professor-setup=';

function readSetupCode() {
  const { hash } = window.location;
  return hash.startsWith(SETUP_HASH) ? hash.slice(SETUP_HASH.length) : '';
}

const SECTION_DEFAULT_EDITOR_MAP = {
  home: 'profile',
  about: 'education',
  publications: 'journalArticles',
  projects: 'talksAndProjects',
  credentials: 'certifications',
  contact: 'references',
};

export default function App() {
  const [route, setRoute] = useState(() =>
    readRoute(window.location.pathname, window.location.hash)
  );
  const { view, section: portfolioSection } = route;
  const [setupCode, setSetupCode] = useState(readSetupCode);
  // From the "forgot password" email: the link being used, then what the sign-in page should say
  const [resetLink, setResetLink] = useState(readResetLink);
  const [signInNotice, setSignInNotice] = useState('');
  const [startWithForgot, setStartWithForgot] = useState(window.location.hash === '#forgot');
  const [clientLoginOpen, setClientLoginOpen] = useState(false);
  const [addDeviceOpen, setAddDeviceOpen] = useState(false);
  const [lmsUser, setLmsUser] = useState(null);
  const [lmsReady, setLmsReady] = useState(false);
  const [roster, setRoster] = useState({ approved: [], pending: [] });
  const [rosterError, setRosterError] = useState('');
  // Quiz progress from the database, by student id
  const [progressById, setProgressById] = useState({});
  const [lmsLocal, setLmsLocal] = useState(loadLmsLocal);
  const [earlierEdits, setEarlierEdits] = useState(findEarlierEdits);
  const [editorState, setEditorState] = useState({ open: false, section: 'journalArticles' });
  const [blogEditorState, setBlogEditorState] = useState({
    open: false,
    tab: 'posts',
    postId: null,
  });

  const isProfessor = lmsUser?.role === 'instructor';
  const visitorCount = useVisitorCount(lmsReady, isProfessor);
  const portfolio = useSharedContent('portfolio', {
    defaults: DEFAULT_PORTFOLIO,
    canSave: isProfessor,
    cache: true,
  });
  const blog = useSharedContent('blog', {
    defaults: INITIAL_BLOG_DATA,
    canSave: isProfessor,
    cache: true,
  });
  const lms = useSharedContent('lms', {
    defaults: DEFAULT_LMS,
    enabled: Boolean(lmsUser),
    canSave: isProfessor,
  });
  const sources = [portfolio, blog, lms];
  const { data: portfolioData, setData: setPortfolioData } = portfolio;
  const { data: blogData, setData: setBlogData } = blog;

  const effectiveBlogData = useMemo(() => {
    const existingPosts = Array.isArray(blogData?.posts) ? blogData.posts : [];
    const deletedDefaults = new Set(blogData?.deletedDefaultPostIds || []);
    const existingIds = new Set(existingPosts.map((p) => p.id));
    const missingDefaults = (INITIAL_BLOG_DATA.posts || []).filter(
      (p) => !existingIds.has(p.id) && !deletedDefaults.has(p.id)
    );
    if (missingDefaults.length === 0) return blogData;
    return {
      ...blogData,
      posts: [...existingPosts, ...missingDefaults],
    };
  }, [blogData]);

  useEffect(() => {
    if (view !== 'lms' && portfolioSection === 'blog') {
      document.body.style.backgroundColor = '#fbf7f0';
      return () => {
        document.body.style.backgroundColor = '';
      };
    }
    document.body.style.backgroundColor = '';
    return undefined;
  }, [view, portfolioSection]);

  // Only the signed-in client can edit, and only once the saved content has loaded
  const canEdit = isProfessor && portfolio.loaded && blog.loaded;
  const saveStatus =
    ['load-error', 'error', 'saving', 'saved'].find((s) => sources.some((c) => c.status === s)) ||
    'idle';

  // The CV approval list now lives in its own private table; drop the old public copy on the next save
  useEffect(() => {
    if (!canEdit || !('approvedCvEmails' in portfolioData || 'approvedCvCodes' in portfolioData)) return;
    setPortfolioData(({ approvedCvEmails: _emails, approvedCvCodes: _codes, ...rest }) => rest);
  }, [canEdit, portfolioData, setPortfolioData]);

  // Study files added before 28 Dec 2026 were public; the professor's first visit moves them
  const filesMovedRef = useRef(false);
  useEffect(() => {
    if (!canEdit || filesMovedRef.current) return;
    filesMovedRef.current = true;
    moveStudyFilesToPrivate([portfolioData, blogData]).catch(() => {
      // Nothing is lost: the files still open, and the next visit tries again
    });
  }, [canEdit, portfolioData, blogData]);

  // Every approved student can read the shared portal content, so it must not list others' emails
  const { data: lmsData, setData: setLmsData, loaded: lmsLoaded } = lms;
  useEffect(() => {
    if (!isProfessor || !lmsLoaded || !roster.approved.length) return;
    const converted = quizAccessByStudentId(lmsData.fullQuizAccessMap, [...roster.approved, ...roster.pending]);
    if (converted) setLmsData((prev) => ({ ...prev, fullQuizAccessMap: converted }));
  }, [isProfessor, lmsData.fullQuizAccessMap, lmsLoaded, roster, setLmsData]);

  useEffect(() => {
    restoreUser()
      .then(setLmsUser)
      .catch(() => setLmsUser(null))
      .finally(() => setLmsReady(true));
  }, []);

  useEffect(() => {
    writeStorage(LMS_LOCAL_KEY, JSON.stringify(lmsLocal));
  }, [lmsLocal]);

  // Keep the address bar, page title and browser history in step
  const navigate = useCallback((next, scroll = 'instant') => {
    const path = routePath(next);
    if (window.location.pathname !== path || window.location.hash) {
      window.history.pushState(null, '', path);
    }
    setRoute(next);
    if (scroll) window.scrollTo({ top: 0, behavior: scroll });
  }, []);

  useEffect(() => {
    if (window.location.hash === '#lms') window.history.replaceState(null, '', '/lms/');
    const onLocationChange = () => {
      if (readResetLink()) setResetLink(readResetLink());
      if (readSetupCode()) setSetupCode(readSetupCode());
      setRoute(readRoute(window.location.pathname, window.location.hash));
    };
    window.addEventListener('popstate', onLocationChange);
    window.addEventListener('hashchange', onLocationChange);
    return () => {
      window.removeEventListener('popstate', onLocationChange);
      window.removeEventListener('hashchange', onLocationChange);
    };
  }, []);

  // The link's key works like a password, so it must not stay in the address bar or history
  useEffect(() => {
    if (resetLink) window.history.replaceState(null, '', '/lms/');
  }, [resetLink]);

  useEffect(() => {
    const meta = pageMeta(route, portfolioData, blogData);
    document.title = meta.title;
    document.querySelector('meta[name="description"]')?.setAttribute('content', meta.description);
    document.querySelector('link[rel="canonical"]')?.setAttribute('href', SITE_URL + meta.path);
  }, [blogData, portfolioData, route]);

  const refreshRoster = useCallback(async () => {
    try {
      const [students, progress] = await Promise.all([listStudents(), loadProgress()]);
      setRoster(students);
      setProgressById(progress);
      setRosterError('');
    } catch {
      setRosterError('Could not load the student list. Please check your connection.');
    }
  }, []);

  // Keep the professor's list current: on sign-in, every minute, and on returning to the tab.
  useEffect(() => {
    if (!isProfessor) return undefined;
    refreshRoster();
    const timer = setInterval(refreshRoster, 60000);
    window.addEventListener('focus', refreshRoster);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', refreshRoster);
    };
  }, [isProfessor, refreshRoster]);

  const handleReviewStudent = async (studentId, decision) => {
    try {
      await reviewStudent(studentId, decision);
      await refreshRoster();
    } catch {
      setRosterError('That change was not saved. Please try again.');
    }
  };

  const handleSignOut = async () => {
    if (isProfessor) {
      const saved = await Promise.all(sources.map((c) => c.save()));
      if (
        saved.includes(false) &&
        !window.confirm('Your last change is not saved yet. Sign out and lose it?')
      ) {
        return;
      }
    }
    setEditorState((prev) => ({ ...prev, open: false }));
    setBlogEditorState((prev) => ({ ...prev, open: false }));
    setLmsUser(null);
    setRoster({ approved: [], pending: [] });
    setProgressById({});
    await signOut();
  };

  const lmsState = useMemo(() => mergeLmsState(lms.data, lmsLocal), [lms.data, lmsLocal]);
  const lmsStateRef = useRef({ shared: lms.data, local: lmsLocal });
  const lmsUserRef = useRef(lmsUser);
  useEffect(() => {
    lmsUserRef.current = lmsUser;
  }, [lmsUser]);
  useEffect(() => {
    lmsStateRef.current = { shared: lms.data, local: lmsLocal };
  }, [lms.data, lmsLocal]);

  const updateLmsState = (updater) => {
    const { shared, local } = lmsStateRef.current;
    const next = splitLmsState(updater(mergeLmsState(shared, local)), shared, local, isProfessor);
    lmsStateRef.current = next;
    setLmsLocal(next.local);
    if (isProfessor) lms.setData(next.shared);
    else if (lmsUser) {
      const own = next.local.students.find((s) => sameEmail(s, lmsUser));
      const before = local.students.find((s) => sameEmail(s, lmsUser));
      if (own && JSON.stringify(pickProgress(own)) !== JSON.stringify(pickProgress(before))) {
        setProgressById((prev) => ({ ...prev, [lmsUser.id]: pickProgress(own) }));
        saveOwnProgress(lmsUser.id, own)
          .then((saved) => {
            setProgressById((prev) => ({ ...prev, [lmsUser.id]: saved }));
            setLmsLocal((prev) => ({
              ...prev,
              students: prev.students.map((s) => (sameEmail(s, lmsUser) ? withSavedProgress(s, saved) : s)),
            }));
            // Finishing a weekly quiz can open the 100 / 150-mark quizzes
            if (shared.contents.some((c) => c.needsAccess)) lms.refresh();
          })
          .catch(() => {
            // Kept in this browser and sent again with the next change
          });
      }
    }
  };

  // A student's progress follows them: load it from the database on sign-in. Progress saved only
  // in this browser by the earlier version of the portal is sent up the first time.
  const studentId = !isProfessor && lmsUser ? lmsUser.id : null;
  useEffect(() => {
    if (!studentId) return undefined;
    let active = true;
    loadProgress()
      .then((progress) => {
        if (!active) return;
        const saved = progress[studentId];
        const { local } = lmsStateRef.current;
        const user = lmsUserRef.current;
        const inBrowser = user && local.students.find((s) => sameEmail(s, user));
        if (saved) {
          setProgressById(progress);
          setLmsLocal((prev) => ({
            ...prev,
            students: [
              withSavedProgress(inBrowser || user, saved),
              ...prev.students.filter((s) => !sameEmail(s, user)),
            ],
          }));
        } else if (inBrowser) {
          setProgressById({ [studentId]: pickProgress(inBrowser) });
          saveOwnProgress(studentId, inBrowser).catch(() => {});
        }
      })
      .catch(() => {
        // Offline: the progress kept in this browser is shown
      });
    return () => {
      active = false;
    };
  }, [studentId]);

  // Accounts, content and quiz progress come from the database. The professor sees only what is
  // saved there, so every device shows the same numbers; a student also sees their own unsent changes.
  const dashboardState = useMemo(() => {
    const accounts = isProfessor ? roster.approved : lmsUser ? [lmsUser] : [];
    return {
      ...lmsState,
      pendingStudents: isProfessor ? roster.pending : [],
      students: accounts.map((account) => ({
        ...account,
        ...(isProfessor
          ? progressById[account.id]
          : lmsState.students.find((s) => sameEmail(s, account)) || progressById[account.id]),
        id: account.id,
        name: account.name,
        firstName: account.firstName,
      })),
    };
  }, [isProfessor, lmsState, lmsUser, progressById, roster]);

  const openLms = () => navigate({ view: 'lms', section: 'home', postSlug: '' });

  const openPortfolio = (section = 'home') =>
    navigate({ view: 'portfolio', section, postSlug: '' });

  const handleSetupDone = (signedInUser) => {
    setSetupCode('');
    setLmsUser(signedInUser);
    openLms();
  };

  const handleResetDone = ({ userId }) => {
    setResetLink(null);
    setStartWithForgot(false);
    setSignInNotice('Your new password is saved. Please sign in with it.');
    setLmsUser((prev) => (prev?.id === userId ? null : prev));
    openLms();
  };

  const handleResetCancel = () => {
    setResetLink(null);
    setStartWithForgot(true);
    openLms();
  };

  const handleNavigateSection = (sectionId) =>
    navigate({ view: 'portfolio', section: sectionId, postSlug: '' });

  const handleSelectPost = (post) =>
    navigate(
      { view: 'portfolio', section: 'blog', postSlug: post ? postSlug(post) : '' },
      null
    );

  const finishEarlierEdits = () => {
    writeStorage(EARLIER_DONE_KEY, 'true');
    setEarlierEdits(null);
  };

  const handleUseEarlierEdits = () => {
    if (earlierEdits.portfolio) setPortfolioData((prev) => ({ ...prev, ...earlierEdits.portfolio }));
    if (earlierEdits.blog) setBlogData((prev) => ({ ...prev, ...earlierEdits.blog }));
    if (earlierEdits.lms) lms.setData((prev) => ({ ...prev, ...earlierEdits.lms }));
    finishEarlierEdits();
  };

  // Offered only until the first edit is saved, so it can never replace newer work
  const offerEarlierEdits =
    canEdit && lms.loaded && earlierEdits && !sources.some((c) => c.isSavedOnce);

  const handleOpenEditor = (sectionOverride) => {
    if (sectionOverride === 'blog' || (!sectionOverride && portfolioSection === 'blog')) {
      setBlogEditorState({ open: true, tab: 'posts', postId: null });
      return;
    }
    const targetSec =
      typeof sectionOverride === 'string'
        ? sectionOverride
        : SECTION_DEFAULT_EDITOR_MAP[portfolioSection] || 'journalArticles';
    setEditorState({ open: true, section: targetSec });
  };
  const openEditor = canEdit ? handleOpenEditor : undefined;

  const handleOpenBlogEditor = (tab = 'posts', postId = null) => {
    setBlogEditorState({ open: true, tab, postId });
  };

  const handleUpdateHeroImage = (nextUrl) => {
    setPortfolioData((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        heroImage: nextUrl,
      },
    }));
  };

  const handleUpdateBlogPostImage = (postId, nextUrl) => {
    setBlogData((prev) => ({
      ...prev,
      posts: (prev.posts || []).map((p) =>
        p.id === postId ? { ...p, coverImage: nextUrl } : p
      ),
    }));
  };

  const handleSyncSocialProfileTile = (tile) => {
    setPortfolioData((prev) => {
      const existing = prev.profile.academicProfiles || [];
      const alreadyExists = existing.some((item) => item.url === tile.url);
      if (alreadyExists) return prev;
      return {
        ...prev,
        profile: {
          ...prev.profile,
          academicProfiles: [...existing, tile],
        },
      };
    });
  };

  if (setupCode) return <ProfessorSetup code={setupCode} onDone={handleSetupDone} />;
  if (resetLink) {
    return <ResetPassword link={resetLink} onDone={handleResetDone} onCancel={handleResetCancel} />;
  }

  return (
    <MotionConfig reducedMotion="user">
      {view === 'lms' ? (
        !lmsReady ? (
          <div className="lms-canvas flex items-center justify-center" role="status">
            Loading…
          </div>
        ) : lmsUser && !lms.loaded ? (
          <div className="lms-canvas flex items-center justify-center p-6 text-center" role="status">
            {lms.status === 'load-error'
              ? 'The portal could not load. Please check your connection and reload the page.'
              : 'Loading…'}
          </div>
        ) : lmsUser ? (
          <LmsDashboard
            user={lmsUser}
            lmsState={dashboardState}
            rosterError={rosterError}
            onReviewStudent={handleReviewStudent}
            onGenderSaved={() => setLmsUser((prev) => prev && { ...prev, needsGender: false })}
            onUpdateState={updateLmsState}
            onRefreshContent={lms.refresh}
            onLogout={handleSignOut}
            onBackToPortfolio={() => openPortfolio('home')}
            onOpenPortfolioEditor={canEdit ? () => handleOpenEditor('journalArticles') : undefined}
          />
        ) : (
          <LmsLogin
            notice={signInNotice}
            startWithForgot={startWithForgot}
            onLogin={(signedInUser) => {
              setSignInNotice('');
              setStartWithForgot(false);
              setLmsUser(signedInUser);
            }}
            onBackToPortfolio={() => openPortfolio('home')}
          />
        )
      ) : (
        <div
          style={
            portfolioSection === 'blog'
              ? { backgroundColor: '#fbf7f0', color: '#251307', minHeight: '100dvh' }
              : undefined
          }
        >
          <a
            href="#main-content"
            className="skip-link"
            onClick={(event) => {
              event.preventDefault();
              document.getElementById('main-content')?.focus();
            }}
          >
            Skip to main content
          </a>

          <Navbar
            activeSection={portfolioSection}
            onNavigateSection={handleNavigateSection}
            onOpenLms={openLms}
            onOpenEditor={openEditor && (() => openEditor())}
            onOpenClientLogin={isProfessor ? undefined : () => setClientLoginOpen(true)}
          />

          <PrintCv data={portfolioData} />

          <main
            id="main-content"
            tabIndex={-1}
            className="no-print"
            style={
              portfolioSection === 'blog'
                ? { backgroundColor: '#fbf7f0', color: '#251307' }
                : undefined
            }
          >
            {portfolioSection !== 'home' && portfolioSection !== 'blog' && (
              <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 pt-6 sm:px-6 lg:px-8">
                <button
                  type="button"
                  onClick={() => handleNavigateSection('home')}
                  className="inline-flex min-h-10 items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition-colors cursor-pointer"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-strong)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <ArrowLeft className="h-4 w-4" style={{ color: 'var(--accent-strong)' }} aria-hidden="true" />
                  <span>Back to home</span>
                </button>

                {openEditor && (
                  <button
                    type="button"
                    onClick={() => handleOpenEditor()}
                    className="inline-flex min-h-10 items-center gap-2 rounded-full px-4 py-2 text-xs font-bold text-white cursor-pointer"
                    style={{
                      backgroundColor: '#ff7a00',
                      boxShadow: '0 6px 18px rgb(255 122 0 / 0.28)',
                    }}
                  >
                    <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Add / Edit / Remove Content</span>
                  </button>
                )}
              </div>
            )}

            {portfolioSection === 'home' && (
              <HomePage
                data={portfolioData}
                blogData={blogData}
                onNavigate={handleNavigateSection}
                onOpenLms={openLms}
                onOpenEditor={openEditor}
                onUpdateHeroImage={canEdit ? handleUpdateHeroImage : undefined}
                visitorCount={visitorCount}
              />
            )}

            {portfolioSection === 'blog' && (
              <BlogPage
                blogData={effectiveBlogData}
                portfolioData={portfolioData}
                activePostSlug={route.postSlug}
                onSelectPost={handleSelectPost}
                onOpenEditor={canEdit ? handleOpenBlogEditor : undefined}
                onUpdateBlogHeroImage={(url) =>
                  setBlogData((prev) => ({ ...prev, heroImage: url }))
                }
                onUpdateArticleCustomBody={(articleId, patch) =>
                  setBlogData((prev) => ({
                    ...prev,
                    articleCustomBodies: {
                      ...(prev.articleCustomBodies || {}),
                      [articleId]: {
                        ...((prev.articleCustomBodies || {})[articleId] || {}),
                        ...patch,
                      },
                    },
                  }))
                }
                onUpdatePostImage={canEdit ? handleUpdateBlogPostImage : undefined}
                onDeletePost={(postId) => {
                  if (!window.confirm('Delete this essay from the website?')) return;
                  setBlogData((prev) => ({
                    ...prev,
                    posts: (prev.posts || []).filter((p) => p.id !== postId),
                    deletedDefaultPostIds: Array.from(
                      new Set([...(prev.deletedDefaultPostIds || []), postId])
                    ),
                  }));
                }}
                onNavigateSection={handleNavigateSection}
                onOpenLms={openLms}
              />
            )}

            {portfolioSection === 'about' && (
              <ProfileSection data={portfolioData} onEditSection={openEditor} />
            )}

            {portfolioSection === 'publications' && (
              <PublicationsSection data={portfolioData} onEditSection={openEditor} />
            )}

            {portfolioSection === 'projects' && (
              <ProjectsAndCredentialsSection
                data={portfolioData}
                mode="projects"
                onEditSection={openEditor}
              />
            )}

            {portfolioSection === 'credentials' && (
              <ProjectsAndCredentialsSection
                data={portfolioData}
                mode="credentials"
                onEditSection={openEditor}
              />
            )}

            {portfolioSection === 'contact' && (
              <ContactSection data={portfolioData} onEditSection={openEditor} />
            )}
          </main>

          {portfolioSection !== 'home' && <footer
            className="no-print border-t py-10 text-sm"
            style={{
              borderColor: 'var(--border-subtle)',
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--text-muted)',
            }}
          >
            <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
              <div>
                <p className="font-serif text-base font-bold" style={{ color: 'var(--text-primary)' }}>
                  {portfolioData.profile.name}
                </p>
                <p className="mt-0.5 text-xs">
                  {portfolioData.profile.role} • {portfolioData.profile.institution}
                </p>
                <VisitorCount count={visitorCount} className="mt-0.5 text-xs" />
              </div>
              <div className="flex flex-wrap items-center gap-4 text-xs">
                {canEdit && (
                  <button
                    type="button"
                    onClick={() => handleOpenEditor()}
                    className="font-bold underline decoration-dotted underline-offset-4 cursor-pointer"
                    style={{ color: 'var(--accent-strong)' }}
                  >
                    Edit Portfolio
                  </button>
                )}
                <button
                  type="button"
                  onClick={openLms}
                  className="font-bold underline decoration-dotted underline-offset-4 cursor-pointer"
                  style={{ color: 'var(--accent-strong)' }}
                >
                  Open LMS Portal
                </button>
                <span>Nagercoil, Tamil Nadu • Updated from Curriculum Vitae (14/11/2026)</span>
              </div>
            </div>
          </footer>}
        </div>
      )}

      {/* Live Portfolio Add / Edit / Remove Studio (Accessible from Researcher Portfolio & Professor LMS Portal) */}
      {canEdit && <PortfolioEditorModal
        open={editorState.open}
        initialSection={editorState.section}
        data={portfolioData}
        onUpdateData={setPortfolioData}
        onResetData={() => setPortfolioData(DEFAULT_PORTFOLIO)}
        onClose={() => setEditorState((prev) => ({ ...prev, open: false }))}
      />}

      {/* Blog, Image Upload & YouTube/Instagram/Website Links Studio */}
      {canEdit && <BlogEditorModal
        open={blogEditorState.open}
        initialTab={blogEditorState.tab}
        initialPostId={blogEditorState.postId}
        blogData={effectiveBlogData}
        heroImage={portfolioData.profile?.heroImage}
        onUpdateBlogData={setBlogData}
        onResetBlogData={() => setBlogData(INITIAL_BLOG_DATA)}
        onUpdateHeroImage={handleUpdateHeroImage}
        onSyncSocialProfileTile={handleSyncSocialProfileTile}
        onClose={() => setBlogEditorState((prev) => ({ ...prev, open: false }))}
      />}

      <ClientLogin
        open={clientLoginOpen}
        onClose={() => setClientLoginOpen(false)}
        onLogin={(signedInUser) => {
          setLmsUser(signedInUser);
          setClientLoginOpen(false);
        }}
      />

      {isProfessor && <AddDeviceDialog open={addDeviceOpen} onClose={() => setAddDeviceOpen(false)} />}

      {isProfessor && (saveStatus === 'error' || saveStatus === 'load-error' || offerEarlierEdits) && (
        <ClientEditBar
          status={saveStatus}
          onRetry={() =>
            sources.forEach((c) => (c.status === 'load-error' ? c.refresh() : c.save()))
          }
          onSignOut={view === 'portfolio' ? handleSignOut : undefined}
          onAddDevice={view === 'portfolio' ? () => setAddDeviceOpen(true) : undefined}
          earlierEdits={offerEarlierEdits}
          onUseEarlier={handleUseEarlierEdits}
          onSkipEarlier={finishEarlierEdits}
        />
      )}

      <WhatsAppAgentWidget
        whatsappNumber={portfolioData?.profile?.whatsappNumber}
        whatsappGreeting={portfolioData?.profile?.whatsappGreeting}
        enabled={portfolioData?.profile?.whatsappEnabled !== false}
        inLms={view === 'lms'}
        isAdmin={isProfessor}
        lmsUser={lmsUser}
        onDisableChatbot={() =>
          setPortfolioData((prev) => ({
            ...prev,
            profile: { ...prev.profile, whatsappEnabled: false },
          }))
        }
        profile={portfolioData?.profile}
        flashcards={lmsUser ? lmsState.flashcards : undefined}
        contents={lmsUser ? lmsState.contents : undefined}
      />
    </MotionConfig>
  );
}
