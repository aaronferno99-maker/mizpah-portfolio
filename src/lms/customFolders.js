// Folders the professor makes inside a topic, e.g. Paper 2 › British Literature › Poetry › Romantic Poets › Odes.
// They are kept with the rest of the shared LMS content as `folders`:
//   { id, name, area, spot, parentId, createdAt }
// area  - the portal page the folder lives on: paper1, paper2, quizzes or flashcards
// spot  - the built-in topic it sits in (see spotKey), so it shows up in the right place
// An item (quiz, material, video or flashcard) is inside a folder when its `folderId` names it.

import { titleText } from './itemTitle';
import { PAPER1_TOPICS, foldersOf, quizPlace, topicInfo } from './quizTopics';
import { getUnit, placeItem } from './syllabus';

export const FOLDER_AREAS = [
  { id: 'paper1', label: 'Paper 1', paper: 'Paper 1' },
  { id: 'paper2', label: 'Paper 2', paper: 'Paper 2' },
  { id: 'quizzes', label: 'Quizzes' },
  { id: 'flashcards', label: 'Flashcards' },
];

/** The built-in place an item sits in, written the same way for every page. */
export function spotKey(paper, topic, folder) {
  return [paper || '', topic || '', folder || ''].join('|');
}

/**
 * Where an item sits on a page. Quizzes and everything in Paper 2 use the literature/genre
 * topics (quizPlace); Paper 1 materials, videos and cards use the unit and subtopic.
 */
export function itemSpot(item, area) {
  if (area === 'quizzes') {
    const place = quizPlace(item);
    const paper = place.topic.startsWith('p1-') ? 'Paper 1' : 'Paper 2';
    return spotKey(paper, place.topic, place.folder);
  }
  const p = placeItem(item);
  if (p.paper === 'Paper 2') {
    const place = quizPlace(item);
    return spotKey('Paper 2', place.topic, place.folder);
  }
  return spotKey('Paper 1', p.unitId, p.subtopic);
}

/** Folders (in creation order) right under a parent, or at the top of a spot. */
export function childFolders(folders, area, spot, parentId = '') {
  return (folders || []).filter(
    (f) => f.area === area && f.spot === spot && (f.parentId || '') === (parentId || '')
  );
}

export function findFolder(folders, id) {
  return id ? (folders || []).find((f) => f.id === id) || null : null;
}

/** The folder and its parents, outermost first. */
export function folderPath(folders, id) {
  const path = [];
  const seen = new Set();
  let cur = findFolder(folders, id);
  while (cur && !seen.has(cur.id)) {
    seen.add(cur.id);
    path.unshift(cur);
    cur = findFolder(folders, cur.parentId);
  }
  return path;
}

/** The folder's id plus every sub-folder below it. */
export function folderAndBelow(folders, id) {
  const out = new Set([id]);
  let grew = true;
  while (grew) {
    grew = false;
    for (const f of folders || []) {
      if (f.parentId && out.has(f.parentId) && !out.has(f.id)) {
        out.add(f.id);
        grew = true;
      }
    }
  }
  return out;
}

/**
 * The folder an item is shown in on a page. An item whose folder was deleted, or whose folder
 * belongs to another topic (because the item was moved), is shown loose in its topic.
 */
export function itemFolderId(item, folders, area) {
  const f = findFolder(folders, item.folderId);
  if (!f || f.area !== area || f.spot !== itemSpot(item, area)) return '';
  return f.id;
}

/** Items shown directly at a spot (folderId '') or directly inside a folder. */
export function inFolder(items, folders, area, folderId) {
  return items.filter((it) => itemFolderId(it, folders, area) === (folderId || ''));
}

/** Items in a folder or any of its sub-folders. */
export function inFolderDeep(items, folders, area, folderId) {
  const ids = folderAndBelow(folders, folderId);
  return items.filter((it) => ids.has(itemFolderId(it, folders, area)));
}

/** Every folder at a spot, with its full path as a label, for "Move to folder" lists. */
export function folderChoices(folders, area, spot) {
  const out = [];
  const walk = (parentId, prefix) => {
    childFolders(folders, area, spot, parentId).forEach((f) => {
      const label = prefix ? `${prefix} › ${titleText(f.name)}` : titleText(f.name);
      out.push({ id: f.id, label });
      walk(f.id, label);
    });
  };
  walk('', '');
  return out;
}

export function newFolder({ name, area, spot, parentId = '' }) {
  return {
    id: `folder-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: name.trim(),
    area,
    spot,
    parentId: parentId || '',
    createdAt: new Date().toISOString(),
  };
}

/** Readable name of a spot, e.g. "British Literature › Poetry" or "Unit I: Teaching Aptitude › Levels of teaching". */
export function spotLabel(spot) {
  const [paper, topic, folder] = spot.split('|');
  const t = topicInfo(topic);
  if (t) {
    const f = folder ? foldersOf(topic).find((x) => x.id === folder) : null;
    return [t.label, f?.label || folder].filter(Boolean).join(' › ');
  }
  const unit = getUnit(topic);
  const p1 = PAPER1_TOPICS.find((x) => x.id === topic);
  return [paper, p1?.label || unit?.name || topic, folder].filter(Boolean).join(' › ');
}
