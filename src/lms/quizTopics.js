import { PAPERS, placeItem, placementFields } from './syllabus';

/** Quizzes are sorted by literature, then by genre (Paper 1 keeps its units). */
export const LIT_TOPICS = [
  { id: 'british', label: 'British Literature', short: 'British' },
  { id: 'american', label: 'American Literature', short: 'American' },
  { id: 'postcolonial', label: 'Postcolonial Literature', short: 'Postcolonial' },
  { id: 'indian', label: 'Indian Literature', short: 'Indian' },
];

export const GENRES = [
  { id: 'drama', label: 'Drama', unitId: 'p2-u1' },
  { id: 'poetry', label: 'Poetry', unitId: 'p2-u2' },
  { id: 'fiction', label: 'Fiction', unitId: 'p2-u3' },
  { id: 'short-story', label: 'Short Story', unitId: 'p2-u3' },
  { id: 'prose', label: 'Non-fiction Prose', unitId: 'p2-u4' },
  { id: 'mixed', label: 'Mixed Genre', unitId: '' },
];

const PAPER1 = PAPERS.find((p) => p.id === 'Paper 1');

export const PAPER1_TOPIC = {
  id: 'paper1',
  label: 'Paper 1: Teaching & Research Aptitude',
  short: 'Paper 1',
};

export const OTHER_TOPIC = { id: 'other', label: 'Other quizzes', short: 'Other' };

/** The folders inside a topic: genres for the literatures, units for Paper 1. */
export function foldersOf(topicId) {
  if (topicId === 'paper1') return PAPER1.units.map((u) => ({ id: u.id, label: `${u.numeral ? `Unit ${u.numeral}: ` : ''}${u.name}` }));
  if (topicId === 'other') return [];
  return GENRES;
}

export function topicInfo(topicId) {
  return [...LIT_TOPICS, PAPER1_TOPIC, OTHER_TOPIC].find((t) => t.id === topicId);
}

export function folderInfo(topicId, folderId) {
  return foldersOf(topicId).find((f) => f.id === folderId);
}

/** Where a quiz lives on the Quizzes page. Older quizzes are placed from their paper/unit. */
export function quizPlace(item = {}) {
  if (item.quizTopic) return { topic: item.quizTopic, folder: item.quizFolder || '' };
  const place = placeItem(item);
  if (place.paper === 'Paper 1') return { topic: 'paper1', folder: place.unitId === 'other' ? '' : place.unitId };
  return { topic: 'other', folder: '' };
}

/** Fields to store on a quiz for a topic and folder (also keeps the paper/unit fields other pages use). */
export function quizFields({ topic, folder }) {
  if (topic === 'paper1') {
    const unit = PAPER1.units.find((u) => u.id === folder) || PAPER1.units[0];
    return { quizTopic: topic, quizFolder: unit.id, ...placementFields({ paper: 'Paper 1', unitId: unit.id, subtopic: '' }) };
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
