// Page addresses and search-engine details, shared by the app and scripts/prerender.mjs.
// Keep this file free of browser and React code.

export const SITE_URL = 'https://mizpah360.in';
export const SITE_NAME = 'Mizpah R';

export const SECTION_PATHS = {
  home: '/',
  about: '/about/',
  publications: '/publications/',
  projects: '/projects/',
  blog: '/blog/',
  credentials: '/credentials/',
  articles: '/articles/',
  contact: '/contact/',
};
export const LMS_PATH = '/lms/';

const HOME_ROUTE = { view: 'portfolio', section: 'home', postSlug: '' };

export function postSlug(post) {
  return String(post.id).replace(/^post-/, '');
}

export function readRoute(pathname, hash = '') {
  if (hash === '#lms') return { view: 'lms', section: 'home', postSlug: '' };
  const [first = '', second = ''] = pathname.replace(/index\.html$/, '').split('/').filter(Boolean);
  if (first === 'lms') return { view: 'lms', section: 'home', postSlug: '' };
  if (first === 'blog' && second) {
    return { view: 'portfolio', section: 'blog', postSlug: decodeURIComponent(second) };
  }
  return first && SECTION_PATHS[first] ? { ...HOME_ROUTE, section: first } : HOME_ROUTE;
}

export function routePath(route) {
  if (route.view === 'lms') return LMS_PATH;
  if (route.postSlug) return `/blog/${encodeURIComponent(route.postSlug)}/`;
  return SECTION_PATHS[route.section] || '/';
}

function shorten(text = '', max = 160) {
  const clean = String(text).replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max - 1).replace(/\s+\S*$/, '')}…`;
}

export function pageMeta(route, portfolio, blog) {
  const { name } = portfolio.profile;
  const path = routePath(route);
  if (route.view === 'lms') {
    return {
      path,
      title: `UGC NET English & Paper 1 Preparation Portal | ${name}`,
      description: `Practise for UGC NET and SET with ${name}: timed Paper 1 and Paper 2 English quizzes, revision flashcards, flipbooks and video lessons. Students can sign up online.`,
    };
  }
  if (route.postSlug) {
    const post = (blog.posts || []).find((p) => postSlug(p) === route.postSlug);
    if (post) {
      return {
        path,
        title: `${post.title} | ${name}`,
        description: shorten(post.excerpt || post.body),
        post,
      };
    }
  }
  const pages = {
    home: {
      title: `${name} | PhD Scholar in English, UGC-NET JRF`,
      description: shorten(
        `${name} is a UGC Senior Research Fellow and PhD scholar in English at Manonmaniam Sundaranar University, Tirunelveli. Publications, blog and UGC NET preparation.`
      ),
    },
    about: {
      title: `About ${name} | Education, Research and Teaching`,
      description: `Education, UGC-NET JRF and GATE results, teaching experience and research interests of ${name}, PhD scholar in English from Nagercoil, Tamil Nadu.`,
    },
    publications: {
      title: `Publications by ${name} | Journal Articles and Book Chapters`,
      description: `Journal articles, Routledge and ICSSR book chapters, and conference papers by ${name} on South Tamil Nadu fiction, postcolonial writing and AI in literary studies.`,
    },
    projects: {
      title: `Projects and Invited Talks | ${name}`,
      description: `Research projects, invited talks, the Vithaigal documentary and UGC NET crash courses by ${name}.`,
    },
    blog: {
      title: `Literary Blog and Research Notes | ${name}`,
      description: `Essays by ${name} on literature, cinema, languages, travel and academic life, with summaries of published research articles.`,
    },
    credentials: {
      title: `Certifications and Awards | ${name}`,
      description: `NPTEL certifications, awards, faculty development programmes and workshops completed by ${name}.`,
    },
    articles: {
      title: `Find an Article by DOI | ${name}`,
      description: `Paste a DOI to see an article's details and open a free, legal copy when one exists, or go to the publisher's page.`,
    },
    contact: {
      title: `Contact ${name} | English Scholar, Nagercoil`,
      description: `Contact ${name} for teaching, research collaboration, invited talks and UGC NET English guidance.`,
    },
  };
  return { path, ...(pages[route.section] || pages.home) };
}
