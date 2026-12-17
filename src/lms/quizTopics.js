import { PAPERS, getUnit, placeItem, placementFields } from './syllabus';

/** 6 Literature Categories (each with Poetry, Fiction, Short Story, Non-fictional Prose, etc.). */
export const LIT_TOPICS = [
  { id: 'british', label: 'British Literature', short: 'British' },
  { id: 'american', label: 'American Literature', short: 'American' },
  { id: 'indian', label: 'Indian Literature', short: 'Indian' },
  { id: 'postcolonial', label: 'Postcolonial Literature', short: 'Postcolonial' },
  { id: 'european', label: 'European Literature', short: 'European' },
  { id: 'world', label: 'World Literature', short: 'World' },
];

/** 6 Other Main Subject Categories (Units V–X of UGC NET English Paper II). */
export const CORE_TOPICS = [
  { id: 'p2-u5', label: 'Language: Concepts, Theories and Pedagogy', short: 'Language & Pedagogy', unitId: 'p2-u5' },
  { id: 'p2-u6', label: 'English in India: History, Evolution and Future', short: 'English in India', unitId: 'p2-u6' },
  { id: 'p2-u7', label: 'Cultural Studies', short: 'Cultural Studies', unitId: 'p2-u7' },
  { id: 'p2-u8', label: 'Literary Criticism', short: 'Literary Criticism', unitId: 'p2-u8' },
  { id: 'p2-u9', label: 'Literary Theory Post World War II', short: 'Literary Theory', unitId: 'p2-u9' },
  { id: 'p2-u10', label: 'Research Methods and Materials in English', short: 'Research Methods', unitId: 'p2-u10' },
];

export const GENRES = [
  { id: 'poetry', label: 'Poetry', unitId: 'p2-u2' },
  { id: 'fiction', label: 'Fiction', unitId: 'p2-u3' },
  { id: 'short-story', label: 'Short Story', unitId: 'p2-u3' },
  { id: 'prose', label: 'Non-fictional Prose', unitId: 'p2-u4' },
  { id: 'drama', label: 'Drama', unitId: 'p2-u1' },
  { id: 'mixed', label: 'Mixed Genre', unitId: '' },
];

const PAPER1 = PAPERS.find((p) => p.id === 'Paper 1');

export const PAPER1_TOPICS = PAPER1.units.map((u) => ({
  id: u.id,
  label: `${u.numeral ? `Unit ${u.numeral}: ` : ''}${u.name}`,
  short: u.name,
  unitId: u.id,
}));

export const OTHER_TOPIC = { id: 'other', label: 'Other quizzes', short: 'Other' };

/** One place for quizzes that cover both papers: Revision and Pre-test. */
export const MIXED_TOPIC = { id: 'mixed', label: 'Mixed Quiz (Paper 1 + Paper 2)', short: 'Mixed Quiz' };
export const MIXED_FOLDERS = [
  { id: 'revision', label: 'Revision' },
  { id: 'pretest', label: 'Pre-test' },
];
export const isMixedQuiz = (item = {}) => item.quizTopic === MIXED_TOPIC.id;

export function customTopicsForPaper(paper, customFolders = []) {
  return (customFolders || [])
    .filter((cf) => cf.isMainTopic && cf.paper === paper)
    .map((cf) => ({ id: cf.id, label: cf.name, short: cf.name, paper: cf.paper }));
}

/** The folders inside a topic: subtopics for Paper 1 & Paper 2 Units V–X, genres for literatures, plus custom folders. */
export function foldersOf(topicId, customFolders = []) {
  const customSubs = (customFolders || [])
    .filter((cf) => !cf.isMainTopic && cf.topicId === topicId)
    .map((cf) => ({ id: cf.name, label: cf.name }));
  const customMain = (customFolders || []).find((cf) => cf.isMainTopic && cf.id === topicId);
  if (customMain) {
    return customSubs.length ? customSubs : [{ id: 'General', label: 'General' }];
  }
  const p1 = PAPER1_TOPICS.find((p) => p.id === topicId);
  if (p1) {
    const unit = getUnit(p1.unitId);
    return [...(unit?.subtopics || []).map((sub) => ({ id: sub, label: sub })), ...customSubs];
  }
  const core = CORE_TOPICS.find((c) => c.id === topicId);
  if (core) {
    const unit = getUnit(core.unitId);
    return [...(unit?.subtopics || []).map((sub) => ({ id: sub, label: sub })), ...customSubs];
  }
  if (topicId === 'other') return customSubs;
  if (topicId === MIXED_TOPIC.id) return [...MIXED_FOLDERS, ...customSubs];
  return [...GENRES, ...customSubs];
}

export function topicInfo(topicId, customFolders = []) {
  const customMain = (customFolders || []).find((cf) => cf.isMainTopic && cf.id === topicId);
  if (customMain) return { id: customMain.id, label: customMain.name, short: customMain.name };
  return [...LIT_TOPICS, ...CORE_TOPICS, ...PAPER1_TOPICS, MIXED_TOPIC, OTHER_TOPIC].find((t) => t.id === topicId);
}

export function folderInfo(topicId, folderId, customFolders = []) {
  return foldersOf(topicId, customFolders).find((f) => f.id === folderId);
}

/** Where a quiz lives on the Quizzes page. */
export function quizPlace(item = {}) {
  if (item.quizTopic === 'paper1') {
    const uId = item.quizFolder && PAPER1_TOPICS.some((p) => p.id === item.quizFolder) ? item.quizFolder : 'p1-u1';
    return { topic: uId, folder: item.subtopic || '' };
  }
  if (item.quizTopic) return { topic: item.quizTopic, folder: item.quizFolder || '' };
  const place = placeItem(item);
  if (place.paper === 'Paper 1') {
    const uId = place.unitId && PAPER1_TOPICS.some((p) => p.id === place.unitId) ? place.unitId : 'p1-u1';
    return { topic: uId, folder: place.subtopic || '' };
  }
  if (CORE_TOPICS.some((c) => c.id === place.unitId)) {
    return { topic: place.unitId, folder: place.subtopic || '' };
  }
  const text = [item.subject, item.module, item.title].filter(Boolean).join(' ').toLowerCase();
  if (/european|brecht|kafka|camus|dostoevsky|ibsen/.test(text)) return { topic: 'european', folder: 'fiction' };
  if (/world|marquez|borges|pamuk|murakami|goethe/.test(text)) return { topic: 'world', folder: 'fiction' };
  if (/american|whitman|melville|dickinson|morrison/.test(text)) return { topic: 'american', folder: 'fiction' };
  if (/indian|raja rao|narayan|ezekiel|karnad|tamil/.test(text)) return { topic: 'indian', folder: 'fiction' };
  if (/postcolonial|african|achebe|ngugi|walcott/.test(text)) return { topic: 'postcolonial', folder: 'fiction' };
  if (/british|chaucer|shakespeare|wordsworth|woolf|eliot/.test(text)) return { topic: 'british', folder: 'poetry' };
  return { topic: 'other', folder: '' };
}

/** Fields to store on a quiz for a topic and folder. */
export function quizFields({ topic, folder }) {
  if (topic === MIXED_TOPIC.id) {
    const f = MIXED_FOLDERS.find((m) => m.id === folder);
    const label = f?.label || folder || MIXED_FOLDERS[0].label;
    return {
      paper: 'Paper 1 & 2',
      unit: undefined,
      subtopic: '',
      quizTopic: MIXED_TOPIC.id,
      quizFolder: folder || MIXED_FOLDERS[0].id,
      subject: `Mixed Quiz ${label}`,
      module: ['Paper 1 & 2', 'Mixed Quiz', label].join(' • '),
    };
  }
  const p1 = PAPER1_TOPICS.find((p) => p.id === topic);
  if (p1) {
    return {
      quizTopic: topic,
      quizFolder: folder || '',
      ...placementFields({ paper: 'Paper 1', unitId: p1.unitId, subtopic: folder || '' }),
    };
  }
  const core = CORE_TOPICS.find((c) => c.id === topic);
  if (core) {
    return {
      quizTopic: topic,
      quizFolder: folder || '',
      ...placementFields({ paper: 'Paper 2', unitId: core.unitId, subtopic: folder || '' }),
    };
  }
  const genre = GENRES.find((g) => g.id === folder) || GENRES[0];
  const lit = LIT_TOPICS.find((t) => t.id === topic);
  return {
    ...placementFields({ paper: 'Paper 2', unitId: genre.unitId, subtopic: '' }),
    quizTopic: topic,
    quizFolder: genre.id,
    subject: [lit?.short, genre.label].filter(Boolean).join(' '),
    module: ['Paper 2', lit?.label, genre.label].filter(Boolean).join(' • '),
  };
}
