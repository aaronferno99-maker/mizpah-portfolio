import { isPublished } from './syllabus';
import { quizPlace } from './quizTopics';

/**
 * Which flashcards a quiz sends students to after they finish it.
 *
 * A quiz stores `flashcardLink`:
 *   - missing or 'auto': the published cards in the same subject and sub-topic as the quiz
 *   - 'pick': only the cards listed in `linkedCardIds` (set by the professor)
 *   - 'off': no flashcard prompt after the quiz
 */
export const LINK_MODES = [
  { id: 'auto', label: 'Same subject and sub-topic' },
  { id: 'pick', label: 'Cards I choose' },
  { id: 'off', label: "Don't ask students" },
];

export function linkMode(quiz = {}) {
  return LINK_MODES.some((m) => m.id === quiz.flashcardLink) ? quiz.flashcardLink : 'auto';
}

const hasContent = (c) => Boolean(`${c.question || ''}${c.keyword || ''}`.trim());

/** Cards that share the quiz's subject and sub-topic (any state). */
export function sameTopicCards(quiz, cards = []) {
  if (!quiz) return [];
  const qp = quizPlace(quiz);
  return cards.filter((c) => {
    if (!hasContent(c)) return false;
    const cp = quizPlace(c);
    return cp.topic === qp.topic && (cp.folder || '') === (qp.folder || '');
  });
}

/** The published cards a student is asked to practise after this quiz. */
export function linkedFlashcards(quiz, cards = []) {
  if (!quiz || quiz.type !== 'quiz') return [];
  const mode = linkMode(quiz);
  if (mode === 'off') return [];
  const ready = cards.filter((c) => isPublished(c) && hasContent(c));
  if (mode === 'pick') {
    const ids = new Set(quiz.linkedCardIds || []);
    return ready.filter((c) => ids.has(c.id));
  }
  return sameTopicCards(quiz, ready);
}
