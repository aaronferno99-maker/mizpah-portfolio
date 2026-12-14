export const SUBJECT_FOCUS_GUIDES = {
  'Teaching & Research Aptitude': {
    paper: 'Paper 1',
    tip: 'Practice 15 minutes daily on Bloom’s Taxonomy levels, experimental vs. ex-post facto research designs, and probability sampling formulas.',
    actionLabel: 'Revise Paper 1 Flashcards',
  },
  'Communication & ICT': {
    paper: 'Paper 1',
    tip: 'Focus on classroom communication barriers, synchronous vs. asynchronous LMS tools, and digital initiatives (SWAYAM, NPTEL, INFLIBNET).',
    actionLabel: 'Open Paper 1 Materials',
  },
  'Literary Theory & Postcolonialism': {
    paper: 'Paper 2',
    tip: 'Map each theorist (Spivak, Bhabha, Said, Derrida) to 2 core terms, exact publication years, and apply them to sample passages.',
    actionLabel: 'Review Theory Flipbook',
  },
  'Regional & Indian Writing in English': {
    paper: 'Paper 2',
    tip: 'Create timeline pairs linking Tamil/Indian authors (Ponneelan, Perumal Murugan, Madhaviah, Joe D’Cruz) with themes and historical settings.',
    actionLabel: 'Revise Regional Lit Deck',
  },
  'ELT & Pronunciation Pedagogy': {
    paper: 'Paper 2',
    tip: 'Concentrate on LSRW assessment rubrics, World Englishes intelligibility frameworks, and IPA phonetic contrasts.',
    actionLabel: 'Practice ELT Quiz',
  },
};

export function diagnoseStudentSubjects(subjectScores = {}) {
  const entries = Object.entries(subjectScores);
  if (!entries.length) {
    return {
      weakestSubject: 'Teaching & Research Aptitude',
      weakestScore: 60,
      guide: SUBJECT_FOCUS_GUIDES['Teaching & Research Aptitude'],
      allSubjects: [],
    };
  }
  const sorted = [...entries].sort((a, b) => a[1] - b[1]);
  const [weakestSubject, weakestScore] = sorted[0];
  return {
    weakestSubject,
    weakestScore,
    guide:
      SUBJECT_FOCUS_GUIDES[weakestSubject] ||
      SUBJECT_FOCUS_GUIDES['Literary Theory & Postcolonialism'],
    allSubjects: entries.map(([name, score]) => ({
      name,
      score,
      paper: SUBJECT_FOCUS_GUIDES[name]?.paper || 'Paper 2',
      needsFocus: score < 72,
    })),
  };
}

export const INITIAL_LMS_DATA = {
  weeklyActivity: [
    { day: 'Mon', hours: 3.4, completions: 14, color: '#a78bfa' },
    { day: 'Tue', hours: 4.8, completions: 21, color: '#f472b6' },
    { day: 'Wed', hours: 3.9, completions: 17, color: '#fb923c' },
    { day: 'Thu', hours: 5.5, completions: 26, color: '#facc15' },
    { day: 'Fri', hours: 3.6, completions: 16, color: '#86efac' },
    { day: 'Sat', hours: 4.4, completions: 19, color: '#60a5fa' },
    { day: 'Sun', hours: 4.1, completions: 18, color: '#c084fc' },
  ],

  flashcards: [],

  contents: [],

  notifications: [
    {
      id: 'notif-2',
      title: 'Paper 1 & Paper 2 Quizzes Live',
      message: 'Timed UGC-NET Paper 1 & Paper 2 quizzes are open with full answer explanations.',
      time: '1h ago',
      kind: 'quiz',
      unread: true,
    },
    {
      id: 'notif-3',
      title: 'Interactive Flipbook Ready',
      message: 'Click highlighted literary terms inside South TN Ecocriticism PDF for analysis tips.',
      time: '3h ago',
      kind: 'material',
      unread: true,
    },
  ],
};

export function computeLevelFromScore(progress) {
  if (progress >= 88) return { level: 'Scholar', levelNumber: 5 };
  if (progress >= 72) return { level: 'Proficient', levelNumber: 4 };
  if (progress >= 55) return { level: 'Intermediate', levelNumber: 3 };
  return { level: 'Beginner', levelNumber: 2 };
}

export function extractYouTubeEmbedUrl(url) {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes('youtube.com')) {
      const id = parsed.searchParams.get('v');
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
    if (parsed.hostname.includes('youtu.be')) {
      const id = parsed.pathname.slice(1);
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
  } catch {
    return null;
  }
  return null;
}
