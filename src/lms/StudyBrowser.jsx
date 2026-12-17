import { useMemo, useState } from 'react';
import { BookOpen, ChevronRight, ClipboardCheck, Layers, Plus, Video } from 'lucide-react';
import ContentCard from './ContentCard';
import FlashcardDeck from './FlashcardDeck';
import FlashcardManager from './FlashcardManager';
import FolderShelf, { FolderTrail } from './FolderShelf';
import { childFolders, findFolder, inFolder, inFolderDeep, spotKey } from './customFolders';
import {
  downloadFlashcardSheetsTemplate,
  downloadFlashcardWordTemplate,
  parseFlashcardsFromFile,
} from './flashcardImportParser';
import { OTHER_UNIT, PAPERS, getPaper, getUnit, isPublished, matchesPlacement, placeItem, placementFields } from './syllabus';
import { CORE_TOPICS, LIT_TOPICS, folderInfo, foldersOf, quizFields, quizPlace, topicInfo } from './quizTopics';

export const SECTIONS = [
  { id: 'quizzes', label: 'Quizzes', icon: ClipboardCheck, types: ['quiz'], addLabel: 'Add quiz here' },
  { id: 'materials', label: 'Flipbooks & PPTs', icon: BookOpen, types: ['material', 'ppt'], addLabel: 'Add flipbook or PPT here' },
  { id: 'videos', label: 'Videos', icon: Video, types: ['video'], addLabel: 'Add video here' },
  { id: 'flashcards', label: 'Flashcards', icon: Layers },
];

const UNIT_TONES = [
  'from-white to-white border-[var(--lms-line)] hover:border-[var(--lms-line-strong)]',
  'from-white to-white border-[var(--lms-line)] hover:border-[var(--lms-line-strong)]',
  'from-white to-white border-[var(--lms-line)] hover:border-[var(--lms-line-strong)]',
  'from-white to-white border-[var(--lms-line)] hover:border-[var(--lms-line-strong)]',
  'from-white to-white border-[var(--lms-line)] hover:border-[var(--lms-line-strong)]',
];

function matchesStudySpot(item, paper, unitId, subtopic) {
  if (paper === 'Paper 2') {
    const place = quizPlace(item);
    const pItem = placeItem(item);
    if (pItem.paper !== 'Paper 2') return false;
    if (unitId === '*') return true;
    if (unitId && place.topic !== unitId) return false;
    if (subtopic && place.folder !== subtopic) return false;
    return true;
  }
  return matchesPlacement(item, { paper, unitId, subtopic });
}

function countAt(contents, cards, placement) {
  const { paper, unitId, subtopic } = placement;
  const here = contents.filter((c) => matchesStudySpot(c, paper, unitId, subtopic));
  return {
    quizzes: here.filter((c) => c.type === 'quiz').length,
    materials: here.filter((c) => c.type === 'material' || c.type === 'ppt').length,
    videos: here.filter((c) => c.type === 'video').length,
    flashcards: cards.filter((c) => matchesStudySpot(c, paper, unitId, subtopic)).length,
  };
}

function CountLine({ counts, sections }) {
  const show = (id) => sections.includes(id) && counts[id];
  const parts = [
    show('quizzes') && `${counts.quizzes} quiz${counts.quizzes === 1 ? '' : 'zes'}`,
    show('materials') && `${counts.materials} flipbook${counts.materials === 1 ? '' : 's'} / PPT${counts.materials === 1 ? '' : 's'}`,
    show('videos') && `${counts.videos} video${counts.videos === 1 ? '' : 's'}`,
    show('flashcards') && `${counts.flashcards} card${counts.flashcards === 1 ? '' : 's'}`,
  ].filter(Boolean);
  return <span className="text-xs font-semibold text-slate-500">{parts.length ? parts.join(' • ') : 'Nothing yet'}</span>;
}

/**
 * Paper → unit → subtopic, then Quizzes, Materials, Videos and Flashcards for that spot.
 */
export default function StudyBrowser({
  paper,
  unitId,
  subtopic, // null = not picked yet, '' = whole unit
  section,
  sections = ['quizzes', 'materials', 'videos', 'flashcards'],
  lockPaper = false,
  onChange,
  contents,
  flashcards,
  isInstructor,
  currentStudent,
  searchQuery = '',
  onOpenContent,
  onDeleteContent,
  onToggleQuizLock,
  onUpdateQuizTimer,
  onMoveContent,
  onSetQuizLayout,
  onSetFlashcardLink,
  onUpload,
  flashcardHandlers,
  area = 'flashcards',
  folderId = '',
  folderApi = null,
}) {
  const setSubtopic = (st) => onChange({ subtopic: st });
  const setSection = (id) => onChange({ section: id });
  const shownSections = SECTIONS.filter((s) => sections.includes(s.id));

  const visibleCards = useMemo(
    () => (isInstructor ? flashcards : flashcards.filter(isPublished)),
    [flashcards, isInstructor]
  );

  const isPaper2Topics = paper === 'Paper 2';
  const paper2Topics = useMemo(() => [...LIT_TOPICS, ...CORE_TOPICS], []);
  const paperInfo = getPaper(paper);
  const p2Topic = isPaper2Topics && unitId ? topicInfo(unitId) : null;
  const p2Folders = isPaper2Topics && unitId ? foldersOf(unitId) : [];
  const p2FolderObj = isPaper2Topics && unitId && subtopic ? folderInfo(unitId, subtopic) : null;

  const unit =
    unitId === '*'
      ? { numeral: '', name: `Everything in ${paper}`, subtopics: [] }
      : unitId === 'other'
      ? OTHER_UNIT
      : isPaper2Topics && p2Topic
      ? { numeral: '', name: p2Topic.label, subtopics: p2Folders.map((f) => f.id) }
      : getUnit(unitId);

  const atLeaf = unitId && (subtopic !== null || unitId === '*' || unitId === 'other');
  const placement =
    isPaper2Topics && p2Topic
      ? quizFields({ topic: unitId, folder: subtopic || '' })
      : { paper, unitId, subtopic: subtopic || '' };

  const hasOther = useMemo(
    () =>
      [...contents, ...visibleCards].some((c) => {
        if (isPaper2Topics) {
          return placeItem(c).paper === 'Paper 2' && quizPlace(c).topic === 'other';
        }
        const p = placeItem(c);
        return p.paper === paper && p.unitId === 'other';
      }),
    [contents, visibleCards, paper, isPaper2Topics]
  );

  const openUnit = (id) => onChange({ unitId: id, subtopic: null });
  const pickPaper = (id) => onChange({ paper: id, unitId: '', subtopic: null });

  const q = searchQuery.trim().toLowerCase();
  const sectionInfo = SECTIONS.find((s) => s.id === section);
  const leafItems =
    atLeaf && sectionInfo.types
      ? contents.filter(
          (c) =>
            sectionInfo.types.includes(c.type) &&
            matchesStudySpot(c, paper, unitId, subtopic || '') &&
            (!q || `${c.title} ${c.description}`.toLowerCase().includes(q))
        )
      : [];
  const spotCards = atLeaf
    ? visibleCards.filter((c) => matchesStudySpot(c, paper, unitId, subtopic || ''))
    : [];

  // Folders the professor made inside this subtopic (only at a real subtopic, not "Whole unit")
  const folders = folderApi?.folders || [];
  const foldersOn = Boolean(folderApi && atLeaf && subtopic && (getUnit(unitId) || p2Topic));
  const spot = foldersOn ? spotKey(paper, unitId, subtopic) : '';
  const openFolder = foldersOn ? findFolder(folders, folderId) : null;
  const fid = openFolder && openFolder.area === area && openFolder.spot === spot ? openFolder.id : '';
  const subFolders = foldersOn ? childFolders(folders, area, spot, fid) : [];
  const here = (list) => (foldersOn ? inFolder(list, folders, area, fid) : list);
  const leafItemsHere = here(leafItems);
  const leafCards = here(spotCards);
  const paperCards = visibleCards.filter((c) => placeItem(c).paper === paper);
  const defaultFcTarget = isPaper2Topics
    ? quizFields({ topic: unitId || LIT_TOPICS[0].id, folder: subtopic || foldersOf(unitId || LIT_TOPICS[0].id)[0]?.id || '' })
    : { paper, unitId: unitId || paperInfo.units[0]?.id || '', subtopic: subtopic || '' };
  const [showFrontManager, setShowFrontManager] = useState(false);
  const leafCounts = atLeaf ? countAt(contents, visibleCards, { paper, unitId, subtopic: subtopic || '' }) : null;
  if (leafCounts && foldersOn) {
    const spotContents = contents.filter((c) => matchesStudySpot(c, paper, unitId, subtopic));
    const deep = (list) => (fid ? inFolderDeep(list, folders, area, fid) : list);
    leafCounts.quizzes = deep(spotContents.filter((c) => c.type === 'quiz')).length;
    leafCounts.materials = deep(spotContents.filter((c) => c.type === 'material' || c.type === 'ppt')).length;
    leafCounts.videos = deep(spotContents.filter((c) => c.type === 'video')).length;
    leafCounts.flashcards = deep(spotCards).length;
  }
  const sectionTypes = sectionInfo.types;
  const folderCount = (id) => {
    const kids = childFolders(folders, area, spot, id).length;
    const list =
      section === 'flashcards'
        ? spotCards.filter((c) => `${c.question || ''}${c.keyword || ''}`.trim())
        : contents.filter((c) => sectionTypes?.includes(c.type) && matchesStudySpot(c, paper, unitId, subtopic));
    const n = inFolderDeep(list, folders, area, id).length;
    const noun = section === 'flashcards' ? 'card' : section === 'videos' ? 'video' : 'item';
    return [kids && `${kids} folder${kids === 1 ? '' : 's'}`, `${n} ${noun}${n === 1 ? '' : 's'}`].filter(Boolean).join(' • ');
  };
  const leafTitle = openFolder && fid ? openFolder.name : p2FolderObj?.label || subtopic || unit?.name;
  const leafPlacement = fid ? { ...placement, folderId: fid } : placement;
  const deckCards = isInstructor ? leafCards.filter(isPublished) : leafCards;

  return (
    <section aria-labelledby="study-heading" className="min-w-0">
      {/* Top of a page both papers share (Flashcards): title, then Paper 1 / Paper 2 tabs with the main action on the same row, like Quizzes */}
      {!lockPaper && !unit && (
        <div className="space-y-4">
          <h2 id="study-heading" className="lms-title text-3xl sm:text-4xl">
            {sectionInfo.label}
          </h2>
          <div className="flex flex-wrap items-stretch gap-3">
            <div role="tablist" aria-label="Choose a paper" className="grid flex-1 grid-cols-2 gap-3 sm:max-w-xl">
              {PAPERS.map((p) => {
                const active = paper === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => pickPaper(p.id)}
                    className={`flex flex-col items-start rounded-2xl border-2 px-5 py-3.5 text-left transition cursor-pointer ${
                      active
                        ? 'border-indigo-950 bg-indigo-950 text-white shadow-md'
                        : 'border-violet-200 bg-white text-indigo-950 hover:bg-violet-50'
                    }`}
                  >
                    <span className="text-lg font-black tracking-tight">{p.label}</span>
                    <span className={`line-clamp-1 text-xs font-semibold ${active ? 'text-violet-200' : 'text-slate-500'}`}>
                      {p.title}
                    </span>
                  </button>
                );
              })}
            </div>
            {section === 'flashcards' && isInstructor && flashcardHandlers && (
              <div className="flex w-full flex-wrap items-center gap-3 sm:w-auto">
                <button
                  type="button"
                  onClick={() => {
                    flashcardHandlers.onAdd({
                      id: `fc-${Date.now()}`,
                      ...placementFields(defaultFcTarget),
                      keyword: '',
                      definition: '',
                      points: [],
                      published: false,
                    });
                    setShowFrontManager(true);
                  }}
                  className="clay-pill-purple inline-flex min-h-12 flex-1 items-center justify-center gap-2 px-7 py-3 text-base font-extrabold shadow-md cursor-pointer sm:flex-none"
                >
                  <Plus className="h-5 w-5" aria-hidden="true" />
                  <span>Create Flashcard</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowFrontManager((s) => !s)}
                  aria-expanded={showFrontManager}
                  className="inline-flex min-h-12 items-center rounded-full border border-violet-200 bg-white px-5 text-sm font-extrabold text-violet-800 shadow-xs hover:bg-violet-50 cursor-pointer"
                >
                  {showFrontManager ? 'Close editor' : `Edit ${paper} cards (${paperCards.length})`}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Breadcrumb */}
      {!(!lockPaper && !unit) && (
      <nav aria-label="Topic path">
        {unit && (
        <ol className="flex flex-wrap items-center gap-1.5 text-sm font-bold text-slate-500">
          <li>
            <button type="button" onClick={() => openUnit('')} className="rounded-md px-1 hover:text-violet-700 cursor-pointer">
              {paper}
            </button>
          </li>
          {unit && (
            <>
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
              <li>
                <button
                  type="button"
                  onClick={() => setSubtopic(null)}
                  className="rounded-md px-1 hover:text-violet-700 cursor-pointer"
                >
                  {unit.numeral ? `Unit ${unit.numeral}: ` : ''}
                  {unit.name}
                </button>
              </li>
            </>
          )}
          {atLeaf && subtopic && (
            <>
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
              {fid ? (
                <li>
                  <button type="button" onClick={() => onChange({ fid: '' })} className="rounded-md px-1 hover:text-violet-700 cursor-pointer">
                    {p2FolderObj?.label || subtopic}
                  </button>
                </li>
              ) : (
                <li className="px-1 text-indigo-950">{p2FolderObj?.label || subtopic}</li>
              )}
            </>
          )}
          {fid && <FolderTrail folders={folders} folderId={fid} onOpen={(id) => onChange({ fid: id })} />}
        </ol>
        )}
        <h2 id="study-heading" className="lms-title mt-1 text-3xl sm:text-4xl">
          {atLeaf ? leafTitle : unit ? unit.name : `${paper}: ${paperInfo.title}`}
        </h2>
      </nav>
      )}

      {section === 'flashcards' && !atLeaf && isInstructor && flashcardHandlers && showFrontManager && (
        <FlashcardManager
          cards={paperCards.some((c) => !isPublished(c)) ? paperCards.filter((c) => !isPublished(c)) : paperCards}
          placement={defaultFcTarget}
          quizzes={contents.filter((c) => c.type === 'quiz')}
          canAdd
          {...flashcardHandlers}
        />
      )}

      {/* Level 1: 12 Topics for Paper 2 (or 10 units for Paper 1) — 2-col mobile grid */}
      {!unitId && (
        <ul className="mt-4 grid grid-cols-2 gap-2.5 sm:mt-5 sm:gap-3 lg:grid-cols-3 2xl:grid-cols-4" role="list">
          {isPaper2Topics
            ? paper2Topics.map((t, idx) => (
                <li key={t.id}>
                  <button
                    type="button"
                    onClick={() => openUnit(t.id)}
                    className={`flex h-full min-h-24 w-full flex-col justify-between gap-2 rounded-2xl border bg-gradient-to-br p-3.5 text-start transition-colors cursor-pointer sm:min-h-32 sm:gap-3 sm:p-5 ${UNIT_TONES[idx % UNIT_TONES.length]}`}
                  >
                    <span className="text-sm font-extrabold leading-snug text-indigo-950 sm:text-base">{t.label}</span>
                    <CountLine sections={sections} counts={countAt(contents, visibleCards, { paper, unitId: t.id })} />
                  </button>
                </li>
              ))
            : paperInfo.units.map((u, idx) => (
                <li key={u.id}>
                  <button
                    type="button"
                    onClick={() => openUnit(u.id)}
                    className={`flex h-full min-h-24 w-full flex-col justify-between gap-2 rounded-2xl border bg-gradient-to-br p-3.5 text-start transition-colors cursor-pointer sm:min-h-32 sm:gap-3 sm:p-5 ${UNIT_TONES[idx % UNIT_TONES.length]}`}
                  >
                    <span>
                      <span className="text-[10px] font-black text-violet-700 sm:text-xs">Unit {u.numeral}</span>
                      <span className="mt-1 block text-sm font-extrabold leading-snug text-indigo-950 sm:text-base">{u.name}</span>
                    </span>
                    <CountLine sections={sections} counts={countAt(contents, visibleCards, { paper, unitId: u.id })} />
                  </button>
                </li>
              ))}
          {hasOther && (
            <li>
              <button
                type="button"
                onClick={() => openUnit('other')}
                className="flex h-full min-h-32 w-full flex-col justify-between gap-3 rounded-2xl border border-dashed border-slate-300 bg-white p-5 text-start hover:shadow-md cursor-pointer"
              >
                <span className="text-base font-extrabold text-indigo-950">Other topics</span>
                <CountLine sections={sections} counts={countAt(contents, visibleCards, { paper, unitId: 'other' })} />
              </button>
            </li>
          )}
          <li>
            <button
              type="button"
              onClick={() => openUnit('*')}
              className="flex h-full min-h-32 w-full flex-col justify-between gap-3 rounded-2xl border border-indigo-950 bg-indigo-950 p-5 text-start text-white hover:shadow-md cursor-pointer"
            >
              <span className="text-base font-extrabold">Everything in {paper}</span>
              <span className="text-xs font-semibold text-violet-200">All units together</span>
            </button>
          </li>
        </ul>
      )}

      {/* Level 2: subtopics — 2-col mobile grid */}
      {unitId && !atLeaf && (
        <ul className="mt-4 grid grid-cols-2 gap-2.5 sm:mt-5 sm:gap-3 lg:grid-cols-3 2xl:grid-cols-4" role="list">
          {(isPaper2Topics ? p2Folders : unit.subtopics.map((st) => ({ id: st, label: st }))).map((stObj, idx) => (
            <li key={stObj.id}>
              <button
                type="button"
                onClick={() => setSubtopic(stObj.id)}
                className={`flex h-full min-h-24 w-full flex-col justify-between gap-2 rounded-2xl border bg-gradient-to-br p-3.5 text-start transition-colors cursor-pointer sm:min-h-28 sm:gap-3 sm:p-5 ${UNIT_TONES[idx % UNIT_TONES.length]}`}
              >
                <span className="text-sm font-extrabold leading-snug text-indigo-950 sm:text-base">{stObj.label}</span>
                <CountLine sections={sections} counts={countAt(contents, visibleCards, { paper, unitId, subtopic: stObj.id })} />
              </button>
            </li>
          ))}
          <li>
            <button
              type="button"
              onClick={() => setSubtopic('')}
              className="flex h-full min-h-28 w-full flex-col justify-between gap-3 rounded-2xl border border-indigo-950 bg-indigo-950 p-5 text-start text-white hover:shadow-md cursor-pointer"
            >
              <span className="text-base font-extrabold">Whole unit</span>
              <span className="text-xs font-semibold text-violet-200">Everything in {unit.name}</span>
            </button>
          </li>
        </ul>
      )}

      {/* Level 3: Quizzes, Materials, Videos, Flashcards */}
      {atLeaf && (
        <div className="mt-5">
          {shownSections.length > 1 && (
          <div role="tablist" aria-label="What to study" className="grid grid-cols-2 gap-2 sm:max-w-xl">
            {shownSections.map((s) => {
              const Icon = s.icon;
              const active = section === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSection(s.id)}
                  className={`flex min-h-14 items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-extrabold transition-colors cursor-pointer ${
                    active ? 'clay-pill-purple text-white' : 'bg-white text-indigo-950 shadow-sm hover:bg-violet-50'
                  }`}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                  {s.label}
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-black ${active ? 'bg-white/25' : 'bg-violet-100 text-violet-800'}`}>
                    {leafCounts[s.id]}
                  </span>
                </button>
              );
            })}
          </div>
          )}

          <div className={shownSections.length > 1 ? 'mt-6' : ''}>
            {foldersOn && (
              <FolderShelf
                folders={folders}
                area={area}
                spot={spot}
                folderId={fid}
                isInstructor={isInstructor}
                title={fid ? `Sub-folders in ${openFolder.name}` : `Subtopics in ${p2FolderObj?.label || subtopic}`}
                countOf={folderCount}
                onOpen={(id) => onChange({ fid: id })}
                onCreate={folderApi.onCreate && ((name, parentId) => folderApi.onCreate({ name, area, spot, parentId }))}
                onRename={folderApi.onRename}
                onDelete={folderApi.onDelete}
              />
            )}
            {section === 'flashcards' ? (
              <>
                {/* With subtopic folders, the cards live inside them: the deck only shows cards that are not in one yet */}
                {(!subFolders.length || deckCards.length > 0) && (
                  <>
                    {subFolders.length > 0 && (
                      <h3 className="mb-3 text-sm font-extrabold text-slate-600">
                        {fid ? `Cards in ${openFolder.name}` : isInstructor ? 'Cards not in a subtopic yet' : `More ${leafTitle} cards`}
                      </h3>
                    )}
                    <FlashcardDeck
                      cards={deckCards}
                      heading={leafTitle}
                      onDelete={isInstructor ? flashcardHandlers?.onDelete : undefined}
                      emptyText={
                        isInstructor && foldersOn && !fid
                          ? 'Make a subtopic folder above (for example by poet or period), open it and add cards there.'
                          : undefined
                      }
                    />
                  </>
                )}
                {isInstructor && flashcardHandlers && (!subFolders.length || leafCards.length > 0 || fid) && (
                  <FlashcardManager
                    cards={leafCards}
                    placement={leafPlacement}
                    quizzes={contents.filter((c) => c.type === 'quiz')}
                    canAdd={Boolean(getUnit(unitId) || p2Topic)}
                    folderArea={foldersOn ? area : ''}
                    folders={folders}
                    onMoveToFolder={folderApi?.onMoveCard}
                    {...flashcardHandlers}
                  />
                )}
              </>
            ) : (
              <>
                {isInstructor && (getUnit(unitId) || p2Topic) && (
                  <div className="mb-4 flex justify-end">
                    <button
                      type="button"
                      onClick={() => onUpload(section, leafPlacement)}
                      className="clay-pill-purple inline-flex h-10 items-center gap-1.5 px-4 text-xs font-extrabold cursor-pointer"
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      {fid ? `${sectionInfo.addLabel.replace(' here', '')} to ${openFolder.name}` : sectionInfo.addLabel}
                    </button>
                  </div>
                )}
                {leafItemsHere.length ? (
                  <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3" role="list">
                    {leafItemsHere.map((item) => (
                      <ContentCard
                        key={item.id}
                        item={item}
                        isInstructor={isInstructor}
                        prevQuiz={currentStudent?.quizResults?.[item.id]}
                        isCompleted={currentStudent?.completedIds?.includes(item.id)}
                        onOpen={onOpenContent}
                        onDelete={onDeleteContent}
                        onToggleLock={onToggleQuizLock}
                        onUpdateTimer={onUpdateQuizTimer}
                        onMove={onMoveContent}
                        onSetLayout={onSetQuizLayout}
                        folderArea={foldersOn ? area : ''}
                        folders={folders}
                        onMoveToFolder={folderApi?.onMoveItem}
                        flashcards={flashcards}
                        onSetFlashcardLink={onSetFlashcardLink}
                      />
                    ))}
                  </ul>
                ) : subFolders.length > 0 ? null : (
                  <div className="fc-empty">
                    <p className="text-base font-extrabold text-indigo-950">No {sectionInfo.label.toLowerCase()} here yet</p>
                    <p className="mt-1 text-sm text-slate-600">
                      {isInstructor ? 'Use the button above to add one to this topic.' : 'Check back soon, or try another topic.'}
                    </p>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
