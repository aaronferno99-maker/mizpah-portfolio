// Builds the timetable from what the professor publishes.
//
// Quizzes, flashcards and study material (flipbooks, slides, videos) appear on
// the day they were published, or on their release date when scheduled.
// The professor's own changes are saved in lmsState.timetable as:
//   { source: 'manual', id, kind, title, date, time, paper, link, note }   a class, live class or anything else
//   { source: 'override', key, date?, time?, title?, note?, hidden? }      a correction to an automatic entry
// Older timetables (one row per date with quiz1Id, quiz2Id, resourceId, flashcardId)
// are read as corrections, so nothing scheduled before is lost.

import { isPublished, placeItem, getUnit } from './syllabus';

export const KINDS = [
  { id: 'class', label: 'Class', plural: 'Classes' },
  { id: 'live', label: 'Live class', plural: 'Live classes' },
  { id: 'quiz', label: 'Quiz', plural: 'Quizzes' },
  { id: 'flashcards', label: 'Flashcards', plural: 'Flashcards' },
  { id: 'revision', label: 'Revision', plural: 'Revision' },
];

export const MANUAL_KINDS = ['class', 'live', 'revision', 'quiz', 'flashcards'];

export function kindInfo(id) {
  return KINDS.find((k) => k.id === id) || KINDS[0];
}

/** YYYY-MM-DD in the viewer's own time zone. */
export function dateKey(d) {
  const x = d instanceof Date ? d : new Date(d);
  if (Number.isNaN(x.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`;
}

function timeKey(d) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** When an item was published: its release date if scheduled, else publish date, else the time stamp in its id. */
export function publishedAt(item = {}) {
  for (const v of [item.releaseAt, item.publishedOn]) {
    if (v) {
      const d = new Date(v);
      if (!Number.isNaN(d.getTime())) return { date: d, scheduled: v === item.releaseAt };
    }
  }
  const m = String(item.id || '').match(/(\d{13})/);
  if (m) return { date: new Date(Number(m[1])), scheduled: false };
  return null;
}

function topicLabel(item) {
  const p = placeItem(item);
  const unit = getUnit(p.unitId);
  return p.subtopic || unit?.name || item.subject || '';
}

function quizDetail(q) {
  if (q.isPreTest) return 'Pre-test';
  const marks = q.quizMarks || (q.daily ? 20 : null);
  return marks ? `${marks} marks` : '';
}

const MATERIAL_WORD = { material: 'Flipbook', ppt: 'Slides', video: 'Video' };

/** One automatic entry per published quiz and study item, and one per flashcard set per day. */
export function buildAutoEntries(contents = [], flashcards = []) {
  const out = [];
  for (const c of contents) {
    if (!isPublished(c)) continue;
    const when = publishedAt(c);
    if (!when) continue;
    if (c.type === 'quiz') {
      out.push({
        key: `quiz:${c.id}`,
        kind: 'quiz',
        title: c.title,
        detail: quizDetail(c),
        paper: placeItem(c).paper,
        date: dateKey(when.date),
        time: when.scheduled ? timeKey(when.date) : '',
        itemId: c.id,
      });
    } else if (MATERIAL_WORD[c.type]) {
      out.push({
        key: `item:${c.id}`,
        kind: 'revision',
        title: c.title,
        detail: MATERIAL_WORD[c.type],
        paper: placeItem(c).paper,
        date: dateKey(when.date),
        time: '',
        itemId: c.id,
      });
    }
  }

  const sets = new Map();
  for (const card of flashcards) {
    if (!isPublished(card)) continue;
    const when = publishedAt(card);
    if (!when) continue;
    const p = placeItem(card);
    const day = dateKey(when.date);
    const key = `fc:${p.paper}|${p.unitId}|${p.subtopic || ''}|${day}`;
    if (!sets.has(key)) {
      sets.set(key, {
        key,
        kind: 'flashcards',
        title: topicLabel(card) || 'Flashcards',
        detail: '',
        paper: p.paper,
        date: day,
        time: '',
        flashcardId: card.id,
        cardIds: [],
      });
    }
    sets.get(key).cardIds.push(card.id);
  }
  for (const s of sets.values()) {
    s.detail = `${s.cardIds.length} card${s.cardIds.length === 1 ? '' : 's'}`;
    out.push(s);
  }
  return out;
}

function isLegacyRow(r) {
  return r && !r.source && ('quiz1Id' in r || 'resourceId' in r || 'flashcardId' in r || 'subject' in r);
}

/** Splits the saved timetable into manual entries and corrections, reading older rows too. */
export function readSaved(timetable = [], autoEntries = []) {
  const manual = [];
  const overrides = new Map();
  const cardSet = new Map();
  for (const a of autoEntries) for (const id of a.cardIds || []) cardSet.set(id, a.key);

  for (const r of Array.isArray(timetable) ? timetable : []) {
    if (!r) continue;
    if (r.source === 'manual') manual.push(r);
    else if (r.source === 'override' && r.key) overrides.set(r.key, r);
    else if (isLegacyRow(r)) {
      const keys = [
        r.quiz1Id && `quiz:${r.quiz1Id}`,
        r.quiz2Id && `quiz:${r.quiz2Id}`,
        r.resourceId && `item:${r.resourceId}`,
        r.flashcardId && cardSet.get(r.flashcardId),
      ].filter(Boolean);
      for (const key of keys) {
        if (!overrides.has(key) && r.date) overrides.set(key, { source: 'override', key, date: r.date });
      }
      if (!keys.length && r.subject && r.date) {
        manual.push({
          source: 'manual',
          id: r.id || `tt-${r.date}`,
          kind: 'revision',
          title: r.subject.replace(/^Paper [12] • /, ''),
          paper: r.paper || '',
          date: r.date,
          time: '',
          link: '',
          note: '',
        });
      }
    }
  }
  return { manual, overrides };
}

/** The saved form of a timetable, dropping corrections whose entry no longer exists. */
export function toSaved(manual, overrides, autoEntries) {
  const live = new Set(autoEntries.map((a) => a.key));
  return [
    ...manual.map((m) => ({ ...m, source: 'manual' })),
    ...[...overrides.values()].filter((o) => live.has(o.key)).map((o) => ({ ...o, source: 'override' })),
  ];
}

/** Every entry the timetable shows, with the professor's corrections applied. */
export function mergeEntries(autoEntries, manual, overrides) {
  const out = [];
  for (const a of autoEntries) {
    const o = overrides.get(a.key);
    out.push({
      ...a,
      source: 'auto',
      date: o?.date || a.date,
      time: o?.time ?? a.time,
      title: o?.title || a.title,
      note: o?.note || '',
      hidden: Boolean(o?.hidden),
      edited: Boolean(o && (o.date || o.time != null || o.title || o.note)),
    });
  }
  for (const m of manual) {
    out.push({ ...m, key: `manual:${m.id}`, source: 'manual', hidden: false });
  }
  return out.sort((x, y) =>
    `${x.date} ${x.time || '99:99'}`.localeCompare(`${y.date} ${y.time || '99:99'}`)
  );
}
