// Paper 1 doubt tutor: finds the professor's own flashcards and quiz explanations that match a
// student's question. Used to ground the AI answer, and on its own when the AI is unavailable.
import { getPaper, getUnit, isPublished, placeItem } from './syllabus';

const PAPER_1 = getPaper('Paper 1');

const STOPWORDS = new Set(
  (
    'a an and are as at be but by can do does for from how i if in into is it its me my not of on or ' +
    'please so that the their them then there these this to was what when where which who why will with ' +
    'you your explain tell about difference between meaning define definition give example examples doubt ' +
    'question answer option options correct wrong right ugc net set paper sir madam mam'
  ).split(' ')
);

// Common words students use that point to a unit even when the unit name is not typed.
const UNIT_HINTS = [
  [/bloom|pedagog|teaching|learner|classroom|lecture|evaluation|cbcs|swayam prabha|moocs?/i, 'p1-u1'],
  [/research|hypothes|sampling|variable|thesis|plagiar|ex-?post|experimental|qualitative|quantitative|apa|mla/i, 'p1-u2'],
  [/passage|comprehension/i, 'p1-u3'],
  [/communicat|barrier|mass media|encoding|decoding|feedback/i, 'p1-u4'],
  [/series|code|coding|percentage|average|ratio|profit|interest|speed|distance|time and work|blood relation/i, 'p1-u5'],
  [/syllogism|argument|deductive|inductive|analog|venn|pramana|anumana|upamana|fallac|premise|logic/i, 'p1-u6'],
  [/data|graph|chart|table|pie|bar|interpretation/i, 'p1-u7'],
  [/\bict\b|internet|intranet|e-?mail|computer|byte|binary|software|hardware|url|http|digital|nme-?ict|e-?gov/i, 'p1-u8'],
  [/environment|pollution|climate|ozone|disaster|earthquake|energy|biodiversity|sdg|kyoto|paris agreement|protection act/i, 'p1-u9'],
  [/nalanda|takshashila|university|ugc|naac|nep|rusa|higher education|value education|kothari|radhakrishnan/i, 'p1-u10'],
];

function words(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .map((w) => w.replace(/^-+|-+$/g, ''))
    .filter((w) => w.length > 2 && !STOPWORDS.has(w));
}

/** The Paper 1 unit a question most likely belongs to, or null. */
export function guessUnit(question) {
  const q = String(question || '').toLowerCase();
  let best = null;
  let bestScore = 0;
  for (const unit of PAPER_1.units) {
    const names = [unit.name, ...unit.subtopics];
    const score = names.reduce((sum, name) => sum + words(name).filter((w) => q.includes(w)).length, 0);
    if (score > bestScore) {
      best = unit;
      bestScore = score;
    }
  }
  if (bestScore >= 2) return best;
  const hint = UNIT_HINTS.find(([pattern]) => pattern.test(q));
  return hint ? getUnit(hint[1]) : best;
}

function quizQuestionText(q) {
  return [q.prompt, q.assertion && `Assertion: ${q.assertion}`, q.reason && `Reason: ${q.reason}`, q.statement1, q.statement2]
    .filter(Boolean)
    .join(' ');
}

/** Paper 1 notes a student may see: published flashcards and released quiz explanations. */
export function buildNotes({ flashcards = [], contents = [] }, { includeDrafts = false } = {}) {
  const now = Date.now();
  const notes = [];

  for (const card of flashcards) {
    if (!includeDrafts && !isPublished(card)) continue;
    const place = placeItem(card);
    if (place.paper !== 'Paper 1' || !card.keyword || !card.definition) continue;
    const points = Array.isArray(card.points) ? card.points : [];
    notes.push({
      id: `fc-${card.id}`,
      kind: 'Flashcard',
      title: card.keyword,
      text: [card.definition, ...points, card.examTip].filter(Boolean).join(' '),
      unitId: place.unitId,
    });
  }

  for (const item of contents) {
    if (item.type !== 'quiz' || !Array.isArray(item.questions)) continue;
    const released = !item.isLocked && (!item.releaseAt || new Date(item.releaseAt).getTime() <= now) && item.published !== false;
    if (!includeDrafts && !released) continue;
    const place = placeItem(item);
    if (place.paper !== 'Paper 1') continue;
    item.questions.forEach((q, idx) => {
      if (!q?.explanation || /^Review the core concept/i.test(q.explanation)) return;
      const answer = Array.isArray(q.options) ? q.options[q.correctIndex] : '';
      notes.push({
        id: `qz-${item.id}-${idx}`,
        kind: 'Quiz explanation',
        title: quizQuestionText(q).slice(0, 160),
        text: [answer && `Answer: ${answer}.`, q.explanation].filter(Boolean).join(' '),
        unitId: place.unitId,
      });
    });
  }
  return notes;
}

/** The notes that best match a question, best first. */
export function searchNotes(notes, question, { limit = 4 } = {}) {
  const qWords = [...new Set(words(question))];
  if (!qWords.length) return [];
  const unit = guessUnit(question);
  return notes
    .map((note) => {
      const title = ` ${words(note.title).join(' ')} `;
      const body = ` ${words(note.text).join(' ')} `;
      let score = 0;
      for (const w of qWords) {
        if (title.includes(` ${w} `)) score += 3;
        else if (title.includes(w)) score += 1.5;
        if (body.includes(` ${w} `)) score += 1;
      }
      if (score > 0 && unit && note.unitId === unit.id) score += 1;
      return { note, score };
    })
    .filter((r) => r.score >= 3)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((r) => r.note);
}

/** A reply built only from the professor's notes, used when the AI cannot answer. */
export function notesOnlyReply(question, matches, reason = '') {
  const unit = guessUnit(question);
  const unitLine = unit ? `This looks like Unit ${unit.numeral}: ${unit.name}.` : '';
  const intro =
    reason === 'limit'
      ? "You've used today's AI questions, so here is what Prof. Mizpah's notes say."
      : reason === 'offline'
        ? "The AI tutor isn't available right now, so here is what Prof. Mizpah's notes say."
        : "Here is what Prof. Mizpah's notes say.";

  if (!matches.length) {
    return [
      reason === 'limit'
        ? "You've used today's AI questions, and I couldn't find this in Prof. Mizpah's notes yet."
        : "The AI tutor isn't available right now, and I couldn't find this in Prof. Mizpah's notes yet.",
      unitLine && `${unitLine} Try the Paper 1 flashcards and quizzes for this unit, or ask Prof. Mizpah on WhatsApp below.`,
    ]
      .filter(Boolean)
      .join('\n\n');
  }

  const body = matches
    .slice(0, 3)
    .map((n) => `• ${n.title}\n${n.text.length > 420 ? `${n.text.slice(0, 417)}…` : n.text}`)
    .join('\n\n');
  return [intro, unitLine, body].filter(Boolean).join('\n\n');
}
