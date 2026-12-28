// Doubt tutor (Paper 1 and Paper 2 English): finds the professor's own flashcards and quiz
// explanations that match a student's question. Used to ground the AI answer, and on its own when
// the AI is unavailable.
import { PAPERS, isPublished, placeItem } from './syllabus';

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
  [/research|hypothes|sampling|variable|ex-?post|experimental|qualitative|quantitative|\bapa\b/i, 'p1-u2'],
  [/passage|comprehension/i, 'p1-u3'],
  [/communicat|barrier|mass media|encoding|decoding|feedback/i, 'p1-u4'],
  [/series|code|coding|percentage|average|ratio|profit|interest|speed|distance|time and work|blood relation/i, 'p1-u5'],
  [/syllogism|argument|deductive|inductive|analog|venn|pramana|anumana|upamana|fallac|premise|logic/i, 'p1-u6'],
  [/data|graph|chart|table|pie|bar|interpretation/i, 'p1-u7'],
  [/\bict\b|internet|intranet|e-?mail|computer|byte|binary|software|hardware|url|http|digital|nme-?ict|e-?gov/i, 'p1-u8'],
  [/environment|pollution|climate|ozone|disaster|earthquake|energy|biodiversity|sdg|kyoto|paris agreement|protection act/i, 'p1-u9'],
  [/nalanda|takshashila|university|ugc|naac|nep|rusa|higher education|value education|kothari|radhakrishnan/i, 'p1-u10'],
  // Paper 2, English (code 30)
  [/derrida|foucault|spivak|bhabha|edward said|orientalism|subaltern|postcolonial|feminis|marxis|lacan|freud|structural|deconstruct|new historic|ecocritic|postmodern|reader-?response|third space|essentialism/i, 'p2-u9'],
  [/aristotle|plato|longinus|sidney|dryden|johnson|wordsworth|coleridge|arnold|eliot|new criticism|rasa|dhvani|alankara|catharsis|mimesis/i, 'p2-u8'],
  [/shakespeare|marlowe|drama|tragedy|comedy|play\b|playwright|ibsen|beckett|pinter|tennessee williams|arthur miller|girish karnad|tendulkar/i, 'p2-u1'],
  [/poem|poet|poetry|sonnet|\bode\b|elegy|ballad|chaucer|milton|donne|keats|shelley|byron|tennyson|browning|yeats|whitman|dickinson|ezekiel|kamala das/i, 'p2-u2'],
  [/novel|fiction|short story|dickens|austen|hardy|woolf|joyce|conrad|hemingway|faulkner|morrison|achebe|ngugi|rushdie|narayan|mulk raj|raja rao|arundhati/i, 'p2-u3'],
  [/essay|prose|bacon|lamb|hazlitt|carlyle|ruskin|autobiograph|biograph|memoir/i, 'p2-u4'],
  [/linguist|phonetic|phonolog|phoneme|morpheme|morpholog|syntax|semantic|pragmatic|chomsky|saussure|\belt\b|language teaching|grammar translation|communicative/i, 'p2-u5'],
  [/macaulay|minute|indian english|english in india|anglicist|orientalist/i, 'p2-u6'],
  [/cultural studies|popular culture|film|cinema|gender|sexuality|caste|race|ethnicity|birmingham|hall\b|williams/i, 'p2-u7'],
  [/\bmla\b|plagiar|dissertation|works cited|citation|archiv/i, 'p2-u10'],
];

function paperOf(unitId) {
  return String(unitId || '').startsWith('p1') ? 'Paper 1' : 'Paper 2';
}

/** "Paper 2, Unit IX: Literary Theory Post World War II" for a unit. */
export function unitLabel(unit) {
  return unit ? `${paperOf(unit.id)}, Unit ${unit.numeral}: ${unit.name}` : '';
}

function words(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .map((w) => w.replace(/^-+|-+$/g, ''))
    .filter((w) => w.length > 2 && !STOPWORDS.has(w));
}

/** The syllabus unit (Paper 1 or Paper 2) a question most likely belongs to, or null. */
export function guessUnit(question) {
  const q = String(question || '').toLowerCase();
  const hint = UNIT_HINTS.find(([pattern]) => pattern.test(q))?.[1];
  let best = null;
  let bestScore = 0;
  for (const unit of PAPERS.flatMap((p) => p.units)) {
    const unitWords = new Set(words([unit.name, ...unit.subtopics].join(' ')));
    let score = [...unitWords].filter((w) => q.includes(w)).length;
    if (unit.id === hint) score += 2;
    if (score > bestScore) {
      best = unit;
      bestScore = score;
    }
  }
  return bestScore >= 2 ? best : null;
}

function quizQuestionText(q) {
  return [q.prompt, q.assertion && `Assertion: ${q.assertion}`, q.reason && `Reason: ${q.reason}`, q.statement1, q.statement2]
    .filter(Boolean)
    .join(' ');
}

/** Notes a student may see: published flashcards and released quiz explanations, both papers. */
export function buildNotes({ flashcards = [], contents = [] }, { includeDrafts = false } = {}) {
  const now = Date.now();
  const notes = [];

  for (const card of flashcards) {
    if (!includeDrafts && !isPublished(card)) continue;
    const place = placeItem(card);
    if (!card.keyword || !card.definition) continue;
    const points = Array.isArray(card.points) ? card.points : [];
    notes.push({
      id: `fc-${card.id}`,
      kind: `${place.paper} flashcard`,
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
    item.questions.forEach((q, idx) => {
      if (!q?.explanation || /^Review the core concept/i.test(q.explanation)) return;
      const answer = Array.isArray(q.options) ? q.options[q.correctIndex] : '';
      notes.push({
        id: `qz-${item.id}-${idx}`,
        kind: `${place.paper} quiz explanation`,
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
  const unitLine = unit ? `This looks like ${unitLabel(unit)}.` : '';
  const intro =
    reason === 'limit'
      ? "You've used today's AI questions, so here is what Prof. Mizpah's notes say."
      : reason === 'busy'
        ? "That was a lot of questions in one minute, so here is what Prof. Mizpah's notes say. Ask the AI again shortly."
      : reason === 'offline'
        ? "The AI tutor isn't available right now, so here is what Prof. Mizpah's notes say."
        : "Here is what Prof. Mizpah's notes say.";

  if (!matches.length) {
    return [
      reason === 'limit'
        ? "You've used today's AI questions, and I couldn't find this in Prof. Mizpah's notes yet."
      : reason === 'busy'
        ? "That was a lot of questions in one minute, and I couldn't find this in Prof. Mizpah's notes. Please ask again shortly."
        : "The AI tutor isn't available right now, and I couldn't find this in Prof. Mizpah's notes yet.",
      unitLine && `${unitLine} Try the flashcards and quizzes for this unit, or ask Prof. Mizpah on WhatsApp below.`,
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
