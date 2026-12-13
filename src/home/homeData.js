// Turns the editable portfolio content into what the home page scenes show.

export function roleLines(role = '') {
  return role
    .split('•')
    .map((part) => part.trim())
    .filter(Boolean)
    .slice(0, 2);
}

const unquote = (title = '') => title.replace(/\.$/, '');

// "Class Struggle in Ponneelan's Black Soil: ..." reads better on a cover without its subtitle
export function shortTitle(title = '') {
  const clean = unquote(title);
  const [main] = clean.split(':');
  return main.length >= 12 ? main : clean;
}

export function publicationTotal(data) {
  const icssr = (data.icssrAndCreative || []).filter(
    (item) => !item.tags?.includes('Creative Publication')
  ).length;
  return (data.journalArticles?.length || 0) + (data.proceedingsChapters?.length || 0) + icssr;
}

export function headlineStats(data) {
  const papers = data.papersPresented || [];
  const national = papers.filter((paper) => paper.scope === 'National').length;
  const exam = (data.profile.highlights || []).find((item) => /NET/.test(item.label));
  return [
    {
      value: String(publicationTotal(data)),
      label: `Publications, with ${data.journalArticles?.length || 0} journal articles`,
    },
    {
      value: String(papers.length),
      label: `Papers presented, ${papers.length - national} of them international`,
    },
    exam && { value: exam.value, label: exam.label },
    {
      value: String(data.certifications?.length || 0),
      label: `Certifications and ${data.fdps?.length || 0} faculty programmes`,
    },
  ].filter(Boolean);
}

// Scopus and Routledge work first, then the journal articles in their saved order
export function selectedWork(data, limit = 8) {
  const chapters = (data.proceedingsChapters || []).filter((item) => item.tags?.includes('SCOPUS'));
  const rest = (data.proceedingsChapters || []).filter((item) => !chapters.includes(item));
  return [...chapters, ...(data.journalArticles || []), ...rest].slice(0, limit);
}

export function topicBalls(data, limit) {
  const interests = (data.profile.researchInterests || []).map((label) => ({
    label,
    kind: 'interest',
  }));
  const courses = (data.certifications || [])
    .map((item) => item.course.split(/[:(–]/)[0].trim())
    .filter((label) => label.length <= 30)
    .map((label) => ({ label, kind: 'course' }));
  const tags = [...new Set(
    [...(data.journalArticles || []), ...(data.proceedingsChapters || [])].flatMap(
      (item) => item.tags || []
    )
  )].map((label) => ({ label, kind: 'tag' }));
  const room = Math.max(0, limit - interests.length);
  const tagCount = Math.min(tags.length, Math.floor(room / 3));
  return [...interests, ...courses.slice(0, room - tagCount), ...tags.slice(0, tagCount)];
}

export function journey(data) {
  const thisYear = new Date().getFullYear();
  const yearOf = (period = '') => Number(period.match(/\d{4}/)?.[0]) || thisYear;
  const entries = [
    ...(data.education || []).map((item) => ({
      year: yearOf(item.period),
      period: item.period,
      title: item.degree,
      place: item.institution,
      detail: [item.badge, item.detail].filter(Boolean).join(' • '),
      // An unfinished degree belongs after everything else in the same year
      order: /\d{4}/.test(item.period) ? 0 : 1,
    })),
    ...(data.experience || []).map((item) => ({
      year: yearOf(item.period),
      period: item.period,
      title: item.title,
      place: item.organization,
      detail: item.bullets?.[0] || '',
      order: 0,
    })),
  ];
  return entries.sort((a, b) => a.year - b.year || a.order - b.order);
}

// Best percentile and best All India Rank, read from the exam results text
export function bigNumbers(data) {
  const exams = data.qualifyingExams || [];
  const best = (pattern, better) => {
    let found = null;
    for (const exam of exams) {
      for (const match of exam.result.matchAll(pattern)) {
        if (!found || better(Number(match[1]), Number(found.value))) {
          found = { value: match[1], exam: exam.exam.replace(/\s*\(.*\)/, ''), when: match[2] };
        }
      }
    }
    return found;
  };
  const percentile = best(/([\d.]+) percentile(?: \(([^)]+)\))?/g, (a, b) => a > b);
  const rank = best(/AIR (\d+)(?: \(([^)]+)\))?/g, (a, b) => a < b);
  return [
    percentile && {
      value: percentile.value,
      label: `Percentile in ${percentile.exam}`,
      note: percentile.when,
    },
    rank && { value: rank.value, label: `All India Rank in ${rank.exam}`, note: rank.when },
    {
      value: String(publicationTotal(data)),
      label: 'Published articles and chapters',
      note: 'Journals, books and proceedings',
    },
    {
      value: String(data.papersPresented?.length || 0),
      label: 'Conference papers presented',
      note: 'National and international',
    },
  ].filter(Boolean);
}

export function papersByYear(data) {
  const counts = {};
  for (const paper of data.papersPresented || []) {
    counts[paper.year] = counts[paper.year] || { International: 0, National: 0 };
    counts[paper.year][paper.scope] = (counts[paper.year][paper.scope] || 0) + 1;
  }
  return Object.entries(counts).sort(([a], [b]) => a.localeCompare(b));
}
