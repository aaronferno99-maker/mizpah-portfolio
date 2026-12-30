// Runs after `vite build`. Gives every page its own HTML file with a title, description, structured
// data and readable text, so Google and AI search can read the site without running the app.
// Also writes sitemap.xml, robots.txt and 404.html.
//
// Phone numbers, email, home address, date of birth and referees are left out on purpose.
import fs from 'node:fs';
import path from 'node:path';
import * as cv from '../src/data/cvData.js';
import { INITIAL_BLOG_DATA } from '../src/data/blogData.js';
import { SITE_NAME, SITE_URL, SECTION_PATHS, pageMeta, postSlug } from '../src/site.js';
import { SUPABASE_ANON_KEY, SUPABASE_URL } from '../src/supabaseConfig.js';

const dist = path.resolve(process.argv[2] || 'dist');
const template = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');

// Content the client saved replaces the built-in content. A failed request stops the build, so the
// live site keeps its last good version instead of going back to the built-in text.
async function loadSaved() {
  const response = await fetch(
    `${SUPABASE_URL}/rest/v1/site_content?select=key,data,updated_at&key=in.(portfolio,blog)`,
    { headers: { apikey: SUPABASE_ANON_KEY }, signal: AbortSignal.timeout(20000) }
  );
  if (!response.ok) throw new Error(`Could not read the saved content (${response.status})`);
  return Object.fromEntries((await response.json()).map((row) => [row.key, row]));
}

const saved = await loadSaved();
const portfolio = { ...cv, ...saved.portfolio?.data };
const blog = { ...INITIAL_BLOG_DATA, ...saved.blog?.data };
const { profile } = portfolio;

const esc = (text = '') =>
  String(text ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const isWebUrl = (url) => /^https?:\/\//.test(url || '');
const absolute = (url) => (url ? new URL(url, `${SITE_URL}/`).href : '');
const list = (items, render) => `<ul>${(items || []).map((item) => `<li>${render(item)}</li>`).join('')}</ul>`;
const paragraphs = (text = '') =>
  String(text).split(/\n+/).filter(Boolean).map((p) => `<p>${esc(p)}</p>`).join('');
const link = (url, label) => (isWebUrl(url) ? `<a href="${esc(url)}">${esc(label)}</a>` : esc(label));

const publications = [
  ...(portfolio.journalArticles || []),
  ...(portfolio.proceedingsChapters || []),
  ...(portfolio.icssrAndCreative || []),
];
const posts = blog.posts || [];

// ---------- Structured data ----------
const personId = `${SITE_URL}/#person`;
const siteId = `${SITE_URL}/#website`;
const person = {
  '@type': 'Person',
  '@id': personId,
  name: profile.name,
  alternateName: ['Mizpah R', 'Mizpah Robin', 'Mizpah 360'],
  url: `${SITE_URL}/`,
  mainEntityOfPage: `${SITE_URL}/`,
  jobTitle: profile.role,
  description: profile.summary,
  affiliation: { '@type': 'CollegeOrUniversity', name: profile.institution },
  alumniOf: (portfolio.education || [])
    .filter((e) => /^(M|B)\.A/.test(e.degree))
    .map((e) => ({ '@type': 'CollegeOrUniversity', name: e.institution })),
  award: (portfolio.awards || []).map((a) => a.title),
  knowsAbout: profile.researchInterests,
  knowsLanguage: profile.languages,
  sameAs: (profile.academicProfiles || []).map((p) => p.url).filter(isWebUrl),
};
const website = {
  '@type': 'WebSite',
  '@id': siteId,
  url: `${SITE_URL}/`,
  name: SITE_NAME,
  alternateName: ['Mizpah 360', 'mizpah360.in'],
  inLanguage: 'en-IN',
  publisher: { '@id': personId },
};
const breadcrumb = (items) => ({
  '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, url], index) => ({
    '@type': 'ListItem',
    position: index + 1,
    name,
    item: SITE_URL + url,
  })),
});

// ---------- Readable text for each page ----------
const publicationItem = (p) =>
  `${esc(p.authors)}. ${p.doi ? link(p.doi, p.title) : esc(p.title)} <i>${esc(p.venue)}</i>`;

const bodies = {
  home: () =>
    `<p>${esc(profile.role)}, ${esc(profile.institution)}</p><p>${esc(profile.summary)}</p>` +
    `<h2>At a glance</h2>${list(profile.highlights, (h) => `${esc(h.value)} ${esc(h.label)}: ${esc(h.detail)}`)}` +
    `<h2>Research interests</h2>${list(profile.researchInterests, esc)}` +
    `<h2>Academic profiles</h2>${list(profile.academicProfiles, (p) => link(p.url, p.label))}`,
  about: () =>
    `<p>${esc(profile.summary)}</p>` +
    `<h2>Education</h2>${list(portfolio.education, (e) => `${esc(e.degree)}, ${esc(e.institution)} (${esc(e.period)}). ${esc(e.detail)}`)}` +
    `<h2>Qualifying exams</h2>${list(portfolio.qualifyingExams, (q) => `${esc(q.exam)}: ${esc(q.result)}`)}` +
    `<h2>Experience</h2>${list(portfolio.experience, (e) => `${esc(e.title)}, ${esc(e.organization)} (${esc(e.period)}). ${(e.bullets || []).map(esc).join(' ')}`)}`,
  publications: () =>
    `<h2>Journal articles</h2>${list(portfolio.journalArticles, publicationItem)}` +
    `<h2>Chapters and proceedings</h2>${list(portfolio.proceedingsChapters, publicationItem)}` +
    `<h2>ICSSR and creative work</h2>${list(portfolio.icssrAndCreative, publicationItem)}` +
    `<h2>Papers presented</h2>${list(portfolio.papersPresented, (p) => `${esc(p.title)} ${esc(p.forum)}`)}`,
  projects: () =>
    list(
      portfolio.talksAndProjects,
      (t) => `<h2>${esc(t.title)}</h2><p>${esc(t.institution)}, ${esc(t.date)}. ${esc(t.description)} ${t.link ? link(t.link, t.linkLabel || t.link) : ''}</p>`
    ),
  blog: () =>
    `<p>${esc(blog.heroSubtitle)}</p>` +
    list(
      posts,
      (p) => `<h2><a href="/blog/${encodeURIComponent(postSlug(p))}/">${esc(p.title)}</a></h2><p>${esc(p.excerpt)}</p>`
    ),
  credentials: () =>
    `<h2>Awards</h2>${list(portfolio.awards, (a) => `${esc(a.title)} (${esc(a.date)})`)}` +
    `<h2>Certifications</h2>${list(portfolio.certifications, (c) => `${esc(c.course)}, ${esc(c.provider)} (${esc(c.year)})`)}` +
    `<h2>Faculty development programmes</h2>${list(portfolio.fdps, esc)}` +
    `<h2>Workshops</h2>${list(portfolio.workshops, esc)}`,
  articles: () =>
    `<p>Paste a DOI to see an article's details. If a free, legal copy exists, you can view or download it. If not, you get a link to the publisher.</p>`,
  contact: () =>
    `<p>${esc(profile.name)} is based in ${esc(profile.location)} and is open to teaching, research collaboration, invited talks and UGC NET English guidance.</p>` +
    list(profile.academicProfiles, (p) => link(p.url, p.label)),
};
const lmsBody = `<p>An online revision portal for UGC NET and SET English and Paper 1, run by ${esc(profile.name)}.</p>
<h2>What students get</h2><ul><li>Timed quizzes for Paper 1 and Paper 2 English, arranged by topic</li><li>Revision flashcards for literary theory, Indian writing in English and teaching aptitude</li><li>Flipbooks, slides and video lessons</li></ul>
<p>Students sign up with their name, phone number, district and email. Access opens after approval.</p>`;

const NAV = [
  ['/', 'Home'],
  ['/about/', 'About'],
  ['/publications/', 'Publications'],
  ['/projects/', 'Projects'],
  ['/blog/', 'Blog'],
  ['/credentials/', 'Credentials'],
  ['/articles/', 'Find an article'],
  ['/contact/', 'Contact'],
  ['/lms/', 'UGC NET portal'],
];
// The loading screen matches the page that is coming: the home page is always night navy, the blog ivory
const bootTone = (pagePath) => (pagePath === '/' ? 'night' : pagePath.startsWith('/blog/') ? 'ivory' : '');

// Search engines and screen readers get this text; on screen a loader shows until the app starts,
// so visitors no longer see plain text jump into the real page.
const layout = (heading, body, tone) =>
  `<div class="boot-loader${tone ? ` is-${tone}` : ''}" role="status" aria-label="Loading"></div><div class="seo-fallback" style="max-width:60rem;margin:0 auto;padding:2rem 1.25rem"><nav aria-label="Main">${NAV.map(
    ([href, label]) => `<a href="${href}">${label}</a>`
  ).join(' ')}</nav><main><h1>${esc(heading)}</h1>${body}</main></div>`;

function writePage({ meta, heading, body, graph, image = `${SITE_URL}/og-image.png`, type = 'website', noindex, file }) {
  const url = SITE_URL + meta.path;
  const jsonLd = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c');
  const head = `${noindex ? '<meta name="robots" content="noindex" />' : `<link rel="canonical" href="${esc(url)}" />`}
    <meta property="og:site_name" content="${esc(SITE_NAME)}" />
    <meta property="og:type" content="${type}" />
    <meta property="og:title" content="${esc(meta.title)}" />
    <meta property="og:description" content="${esc(meta.description)}" />
    <meta property="og:url" content="${esc(url)}" />
    <meta property="og:image" content="${esc(image)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <script type="application/ld+json">${jsonLd}</script>
  </head>`;
  // Replacement functions keep "$" in the content from being read as a pattern
  const html = template
    .replace(/<title>[\s\S]*?<\/title>/, () => `<title>${esc(meta.title)}</title>`)
    .replace(/<meta\s+name="description"[\s\S]*?\/>/, () => `<meta name="description" content="${esc(meta.description)}" />`)
    .replace('</head>', () => head)
    .replace('<div id="root"></div>', () => `<div id="root">${noindex ? '' : layout(heading, body, bootTone(meta.path))}</div>`);
  const target = path.join(dist, file || path.join(decodeURIComponent(meta.path), 'index.html'));
  if (!target.startsWith(dist + path.sep)) throw new Error(`Unexpected page address: ${meta.path}`);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, html);
}

const HEADINGS = {
  home: profile.name,
  about: `About ${profile.name}`,
  publications: `Publications by ${profile.name}`,
  projects: 'Projects and invited talks',
  blog: blog.heroTitle,
  credentials: 'Certifications and awards',
  articles: 'Find an article by DOI',
  contact: `Contact ${profile.name}`,
};
const sitemap = [];
const portfolioDate = saved.portfolio?.updated_at?.slice(0, 10);
const blogDate = saved.blog?.updated_at?.slice(0, 10);

for (const section of Object.keys(SECTION_PATHS)) {
  const meta = pageMeta({ view: 'portfolio', section, postSlug: '' }, portfolio, blog);
  const isProfile = section === 'home' || section === 'about';
  const page = {
    '@type': isProfile ? 'ProfilePage' : section === 'blog' ? 'Blog' : section === 'articles' ? 'WebPage' : 'CollectionPage',
    '@id': `${SITE_URL}${meta.path}#page`,
    url: SITE_URL + meta.path,
    name: meta.title,
    description: meta.description,
    isPartOf: { '@id': siteId },
    ...(isProfile ? { mainEntity: { '@id': personId } } : section === 'articles' ? {} : { about: { '@id': personId } }),
  };
  const graph = [website, person, page];
  if (section !== 'home') graph.push(breadcrumb([['Home', '/'], [HEADINGS[section], meta.path]]));
  if (section === 'publications') {
    publications.forEach((p) =>
      graph.push({
        '@type': p.tags?.includes('Poetry') ? 'CreativeWork' : 'ScholarlyArticle',
        headline: p.title,
        name: p.title,
        author: { '@id': personId },
        ...(/^\d{4}$/.test(p.year) ? { datePublished: p.year } : {}),
        ...(isWebUrl(p.doi) ? { sameAs: p.doi } : {}),
        isPartOf: { '@type': 'CreativeWork', name: p.venue },
      })
    );
  }
  writePage({ meta, heading: HEADINGS[section], body: bodies[section](), graph });
  sitemap.push([meta.path, section === 'blog' ? blogDate : portfolioDate]);
}

for (const post of posts) {
  const slug = postSlug(post);
  const meta = pageMeta({ view: 'portfolio', section: 'blog', postSlug: slug }, portfolio, blog);
  const image = post.coverImage && !post.coverImage.startsWith('data:') ? absolute(post.coverImage) : undefined;
  const date = /^\d{4}-\d{2}-\d{2}$/.test(post.date || '') ? post.date : undefined;
  writePage({
    meta,
    heading: post.title,
    body: `<p>By ${esc(profile.name)}${date ? `, ${date}` : ''}</p><p>${esc(post.excerpt)}</p>${paragraphs(post.body)}`,
    type: 'article',
    image,
    graph: [
      website,
      person,
      {
        '@type': 'BlogPosting',
        headline: post.title,
        description: meta.description,
        url: SITE_URL + meta.path,
        mainEntityOfPage: SITE_URL + meta.path,
        author: { '@id': personId },
        articleSection: post.category,
        inLanguage: 'en-IN',
        ...(image ? { image } : {}),
        ...(date ? { datePublished: date } : {}),
      },
      breadcrumb([['Home', '/'], ['Blog', '/blog/'], [post.title, meta.path]]),
    ],
  });
  sitemap.push([meta.path, date]);
}

const lmsMeta = pageMeta({ view: 'lms' }, portfolio, blog);
writePage({
  meta: lmsMeta,
  heading: 'UGC NET English and Paper 1 preparation portal',
  body: lmsBody,
  graph: [website, person, breadcrumb([['Home', '/'], ['UGC NET portal', lmsMeta.path]])],
});
sitemap.push([lmsMeta.path]);

// Essays published since the last build open through this page until the next daily build
writePage({
  meta: { path: '/', title: SITE_NAME, description: '' },
  graph: [website],
  noindex: true,
  file: '404.html',
});

fs.writeFileSync(
  path.join(dist, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemap
    .map(([p, date]) => `  <url><loc>${esc(SITE_URL + p)}</loc>${date ? `<lastmod>${date}</lastmod>` : ''}</url>`)
    .join('\n')}\n</urlset>\n`
);
fs.writeFileSync(
  path.join(dist, 'robots.txt'),
  [
    'User-agent: *',
    'Allow: /',
    '',
    'User-agent: Googlebot',
    'Allow: /',
    '',
    'User-agent: Google-Extended',
    'Allow: /',
    '',
    'User-agent: OAI-SearchBot',
    'Allow: /',
    '',
    'User-agent: PerplexityBot',
    'Allow: /',
    '',
    `Sitemap: ${SITE_URL}/sitemap.xml`,
    `# AI Knowledge Card: ${SITE_URL}/llms.txt`,
    '',
  ].join('\n')
);
console.log(`Prepared ${sitemap.length} pages for search engines`);
