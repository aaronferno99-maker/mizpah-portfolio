import { useEffect, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { ArrowLeft, Edit3 } from 'lucide-react';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import ResearchRoadmap from './components/ResearchRoadmap';
import ProfileSection from './components/ProfileSection';
import PublicationsSection from './components/PublicationsSection';
import ProjectsAndCredentialsSection from './components/ProjectsAndCredentialsSection';
import ContactSection from './components/ContactSection';
import BlogPage from './components/BlogPage';
import BlogEditorModal from './components/BlogEditorModal';
import PortfolioEditorModal from './components/PortfolioEditorModal';
import LmsLogin from './lms/LmsLogin';
import LmsDashboard from './lms/LmsDashboard';
import { INITIAL_LMS_DATA } from './lms/lmsData';
import { INITIAL_BLOG_DATA } from './data/blogData';
import * as defaultCvData from './data/cvData';

const LMS_STORAGE_KEY = 'mizpah_lms_state_v3';
const USER_STORAGE_KEY = 'mizpah_lms_user_v3';
const PORTFOLIO_STORAGE_KEY = 'mizpah_portfolio_data_v1';
const BLOG_STORAGE_KEY = 'mizpah_blog_data_v4';

function getInitialPortfolioData() {
  return {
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
}

function loadInitialPortfolioData() {
  try {
    const raw = localStorage.getItem(PORTFOLIO_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.profile && parsed?.journalArticles) {
        return parsed;
      }
    }
  } catch {
    // Fallback to default CV
  }
  return getInitialPortfolioData();
}

function loadInitialLmsState() {
  try {
    const raw = localStorage.getItem(LMS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.contents && parsed?.students && parsed?.flashcards) {
        return parsed;
      }
    }
  } catch {
    // Fallback to initial state
  }
  return {
    contents: INITIAL_LMS_DATA.contents,
    students: INITIAL_LMS_DATA.users.students,
    pendingStudents: INITIAL_LMS_DATA.users.pendingStudents,
    weeklyActivity: INITIAL_LMS_DATA.weeklyActivity,
    notifications: INITIAL_LMS_DATA.notifications,
    flashcards: INITIAL_LMS_DATA.flashcards,
  };
}

function loadInitialUser() {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function loadInitialBlogData() {
  try {
    const raw = localStorage.getItem(BLOG_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed?.posts)) {
        return { ...INITIAL_BLOG_DATA, ...parsed };
      }
    }
  } catch {
    // Fallback to initial blog content
  }
  return INITIAL_BLOG_DATA;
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
  const [view, setView] = useState(() =>
    typeof window !== 'undefined' && window.location.hash === '#lms' ? 'lms' : 'portfolio'
  );
  const [portfolioSection, setPortfolioSection] = useState('home');
  const [portfolioData, setPortfolioData] = useState(loadInitialPortfolioData);
  const [blogData, setBlogData] = useState(loadInitialBlogData);
  const [editorState, setEditorState] = useState({ open: false, section: 'journalArticles' });
  const [blogEditorState, setBlogEditorState] = useState({
    open: false,
    tab: 'posts',
    postId: null,
  });
  const [selectedBlogPostId, setSelectedBlogPostId] = useState(null);
  const [lmsUser, setLmsUser] = useState(loadInitialUser);
  const [lmsState, setLmsState] = useState(loadInitialLmsState);

  useEffect(() => {
    try {
      localStorage.setItem(BLOG_STORAGE_KEY, JSON.stringify(blogData));
    } catch {
      // Ignore storage quota errors
    }
  }, [blogData]);

  useEffect(() => {
    try {
      localStorage.setItem(PORTFOLIO_STORAGE_KEY, JSON.stringify(portfolioData));
    } catch {
      // Ignore storage quota errors
    }
  }, [portfolioData]);

  useEffect(() => {
    try {
      localStorage.setItem(LMS_STORAGE_KEY, JSON.stringify(lmsState));
    } catch {
      // Ignore storage quota errors
    }
  }, [lmsState]);

  useEffect(() => {
    try {
      if (lmsUser) localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(lmsUser));
      else localStorage.removeItem(USER_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }, [lmsUser]);

  useEffect(() => {
    const onHashChange = () => {
      if (window.location.hash === '#lms') setView('lms');
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const openLms = () => {
    window.history.replaceState(null, '', '#lms');
    setView('lms');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const openPortfolio = (section = 'home') => {
    window.history.replaceState(null, '', '#overview');
    setView('portfolio');
    setPortfolioSection(section);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleNavigateSection = (sectionId) => {
    setPortfolioSection(sectionId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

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

  const handleRequestStudentAccess = ({ name, email, targetPaper }) => {
    const newReq = {
      id: `pend-${Date.now()}`,
      name,
      firstName: name.split(' ')[0],
      email,
      targetPaper,
      requestedAt: 'Just now',
    };
    setLmsState((prev) => ({
      ...prev,
      pendingStudents: [newReq, ...(prev.pendingStudents || [])],
      notifications: [
        {
          id: `notif-${Date.now()}`,
          title: 'New Student Access Request',
          message: `${name} (${email}) requested login approval for ${targetPaper}.`,
          time: 'Just now',
          kind: 'approval',
          unread: true,
        },
        ...prev.notifications,
      ],
    }));
  };

  return (
    <MotionConfig reducedMotion="user">
      {view === 'lms' ? (
        lmsUser ? (
          <LmsDashboard
            user={lmsUser}
            lmsState={lmsState}
            onUpdateState={setLmsState}
            onLogout={() => setLmsUser(null)}
            onBackToPortfolio={() => openPortfolio('home')}
            onOpenPortfolioEditor={() => handleOpenEditor('journalArticles')}
          />
        ) : (
          <LmsLogin
            approvedStudents={lmsState.students}
            pendingStudents={lmsState.pendingStudents || []}
            onLogin={(signedInUser) => setLmsUser(signedInUser)}
            onRequestStudentAccess={handleRequestStudentAccess}
            onBackToPortfolio={() => openPortfolio('home')}
          />
        )
      ) : (
        <>
          <a href="#main-content" className="skip-link">
            Skip to main content
          </a>

          <Navbar
            activeSection={portfolioSection}
            onNavigateSection={handleNavigateSection}
            onOpenLms={openLms}
            onOpenEditor={() => handleOpenEditor()}
          />

          <main id="main-content" tabIndex={-1}>
            {portfolioSection !== 'home' && (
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
                  <span>Back to Home &amp; Research Roadmap</span>
                </button>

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
              </div>
            )}

            {portfolioSection === 'home' && (
              <>
                <Hero
                  data={portfolioData}
                  onNavigate={handleNavigateSection}
                  onOpenEditor={handleOpenEditor}
                  onUpdateHeroImage={handleUpdateHeroImage}
                />
                <ResearchRoadmap data={portfolioData} onNavigate={handleNavigateSection} />
              </>
            )}

            {portfolioSection === 'blog' && (
              <BlogPage
                blogData={blogData}
                portfolioData={portfolioData}
                initialSelectedPostId={selectedBlogPostId}
                onOpenEditor={handleOpenBlogEditor}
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
                onUpdatePostImage={handleUpdateBlogPostImage}
                onDeletePost={(postId) =>
                  setBlogData((prev) => ({
                    ...prev,
                    posts: (prev.posts || []).filter((p) => p.id !== postId),
                  }))
                }
                onNavigateSection={handleNavigateSection}
                onOpenLms={openLms}
              />
            )}

            {portfolioSection === 'about' && (
              <ProfileSection data={portfolioData} onEditSection={handleOpenEditor} />
            )}

            {portfolioSection === 'publications' && (
              <PublicationsSection data={portfolioData} onEditSection={handleOpenEditor} />
            )}

            {portfolioSection === 'projects' && (
              <ProjectsAndCredentialsSection
                data={portfolioData}
                mode="projects"
                onEditSection={handleOpenEditor}
              />
            )}

            {portfolioSection === 'credentials' && (
              <ProjectsAndCredentialsSection
                data={portfolioData}
                mode="credentials"
                onEditSection={handleOpenEditor}
              />
            )}

            {portfolioSection === 'contact' && (
              <ContactSection data={portfolioData} onEditSection={handleOpenEditor} />
            )}
          </main>

          <footer
            className="border-t py-10 text-sm"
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
              </div>
              <div className="flex flex-wrap items-center gap-4 text-xs">
                <button
                  type="button"
                  onClick={() => handleOpenEditor()}
                  className="font-bold underline decoration-dotted underline-offset-4 cursor-pointer"
                  style={{ color: 'var(--accent-strong)' }}
                >
                  Edit Portfolio
                </button>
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
          </footer>
        </>
      )}

      {/* Live Portfolio Add / Edit / Remove Studio (Accessible from Researcher Portfolio & Professor LMS Portal) */}
      <PortfolioEditorModal
        open={editorState.open}
        initialSection={editorState.section}
        data={portfolioData}
        onUpdateData={setPortfolioData}
        onResetData={() => setPortfolioData(getInitialPortfolioData())}
        onClose={() => setEditorState((prev) => ({ ...prev, open: false }))}
      />

      {/* Blog, Image Upload & YouTube/Instagram/Website Links Studio */}
      <BlogEditorModal
        open={blogEditorState.open}
        initialTab={blogEditorState.tab}
        initialPostId={blogEditorState.postId}
        blogData={blogData}
        heroImage={portfolioData.profile?.heroImage}
        onUpdateBlogData={setBlogData}
        onResetBlogData={() => setBlogData(INITIAL_BLOG_DATA)}
        onUpdateHeroImage={handleUpdateHeroImage}
        onSyncSocialProfileTile={handleSyncSocialProfileTile}
        onClose={() => setBlogEditorState((prev) => ({ ...prev, open: false }))}
      />
    </MotionConfig>
  );
}
