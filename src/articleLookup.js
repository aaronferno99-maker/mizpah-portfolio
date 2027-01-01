// Finds an article by its DOI. OpenAlex says whether a free, legal copy exists and where it is;
// Crossref fills in the details when OpenAlex does not know the DOI or cannot be reached.
// Both are open services that need no key. No other source of files is used, on purpose.

const OPENALEX_FIELDS =
  'title,publication_year,type,is_retracted,authorships,primary_location,best_oa_location,locations';

const LICENSES = {
  'public-domain': 'Public domain',
  cc0: 'CC0',
};

const VERSIONS = {
  publishedVersion: 'Published version',
  acceptedVersion: 'Accepted manuscript, before the journal’s final layout',
  submittedVersion: 'Preprint, before peer review',
};

// Accepts a bare DOI, "doi: 10…", a doi.org link or a publisher link that contains the DOI
export function parseDoi(input = '') {
  let text = String(input).trim();
  const isLink = /^https?:\/\//i.test(text);
  if (isLink) text = text.replace(/[?#].*$/, '');
  try {
    text = decodeURIComponent(text);
  } catch {
    // Not encoded: use it as typed
  }
  let doi = text.match(/10\.\d{4,9}\/\S+/)?.[0];
  if (!doi) return '';
  if (isLink && !/^https?:\/\/(dx\.)?doi\.org\//i.test(text)) {
    doi = doi.replace(/\/(full|pdf|epdf|abstract|html|summary)\/?$/i, '');
  }
  doi = doi.replace(/[.,;:'"”’\]}>]+$/, '');
  // Drop a closing bracket only when it was not opened inside the DOI
  while (doi.endsWith(')') && doi.split(')').length > doi.split('(').length) doi = doi.slice(0, -1);
  return doi;
}

const encodeDoi = (doi) => doi.split('/').map(encodeURIComponent).join('/');
export const doiLink = (doi) => `https://doi.org/${encodeDoi(doi)}`;

const webUrl = (url) => (/^https?:\/\//i.test(url || '') ? url : '');

// Titles sometimes arrive with markup such as <i>…</i>
function plainText(html) {
  if (!html) return '';
  const doc = new DOMParser().parseFromString(String(html), 'text/html');
  return doc.body.textContent.replace(/\s+/g, ' ').trim();
}

// null: the service has no record. Throws when the service could not answer.
async function getJson(url, signal) {
  // One controller for both the time limit and a newer search; AbortSignal.any is missing on older phones
  const request = new AbortController();
  const stop = () => request.abort();
  const timer = setTimeout(stop, 15000);
  signal?.addEventListener('abort', stop);
  try {
    const response = await fetch(url, { signal: request.signal, referrerPolicy: 'no-referrer' });
    if (response.status === 404) return null;
    if (!response.ok) throw new Error(`Lookup failed (${response.status})`);
    return await response.json();
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', stop);
  }
}

function licenseName(id) {
  if (!id) return '';
  if (LICENSES[id]) return LICENSES[id];
  return /^cc-/.test(id) ? id.toUpperCase().replace('CC-', 'CC ') : '';
}

function freeCopy(work) {
  const open = [work.best_oa_location, ...(work.locations || [])].filter((l) => l?.is_oa);
  // A direct PDF beats a web page, whichever is listed first
  const copy = open.find((l) => webUrl(l.pdf_url)) || open.find((l) => webUrl(l.landing_page_url));
  if (!copy) return null;
  return {
    pdfUrl: webUrl(copy.pdf_url),
    pageUrl: webUrl(copy.landing_page_url),
    host: copy.source?.display_name || '',
    license: licenseName(copy.license),
    version: VERSIONS[copy.version] || '',
  };
}

function fromOpenAlex(work) {
  return {
    title: plainText(work.title),
    authors: (work.authorships || []).map((a) => a.author?.display_name).filter(Boolean),
    year: work.publication_year || '',
    venue: work.primary_location?.source?.display_name || '',
    retracted: Boolean(work.is_retracted),
    copy: freeCopy(work),
  };
}

function fromCrossref(work) {
  return {
    title: plainText(work.title?.[0]),
    authors: (work.author || [])
      .map((a) => a.name || [a.given, a.family].filter(Boolean).join(' '))
      .filter(Boolean),
    year: work.issued?.['date-parts']?.[0]?.[0] || '',
    venue: plainText(work['container-title']?.[0]) || work.publisher || '',
    retracted: false,
    copy: null,
  };
}

// Returns null when neither service knows the DOI. `copyChecked` is false when only the details
// could be read, so the page never claims there is no free copy without having looked.
export async function findArticle(doi, signal) {
  let openAlexFailed = false;
  try {
    const work = await getJson(
      `https://api.openalex.org/works/doi:${encodeDoi(doi)}?select=${OPENALEX_FIELDS}`,
      signal
    );
    if (work) return { doi, ...fromOpenAlex(work), copyChecked: true };
  } catch (error) {
    if (signal?.aborted) throw error;
    openAlexFailed = true;
  }
  const record = await getJson(`https://api.crossref.org/works/${encodeDoi(doi)}`, signal);
  if (record?.message) return { doi, ...fromCrossref(record.message), copyChecked: false };
  if (openAlexFailed) throw new Error('Lookup incomplete');
  return null;
}
