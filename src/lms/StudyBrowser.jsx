import { useMemo, useState } from 'react';
import { BookOpen, ChevronRight, ClipboardCheck, Layers, Plus, Video } from 'lucide-react';
import ContentCard from './ContentCard';
import FlashcardDeck from './FlashcardDeck';
import FlashcardManager from './FlashcardManager';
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
  'from-violet-100 to-white border-violet-200',
  'from-rose-100 to-white border-rose-200',
  'from-amber-100 to-white border-amber-200',
  'from-sky-100 to-white border-sky-200',
  'from-emerald-100 to-white border-emerald-200',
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
  onUpload,
  flashcardHandlers,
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
  const leafCards = atLeaf
    ? visibleCards.filter((c) => matchesStudySpot(c, paper, unitId, subtopic || ''))
    : [];
  const paperCards = visibleCards.filter((c) => placeItem(c).paper === paper);
  const defaultFcTarget = isPaper2Topics
    ? quizFields({ topic: unitId || LIT_TOPICS[0].id, folder: subtopic || foldersOf(unitId || LIT_TOPICS[0].id)[0]?.id || '' })
    : { paper, unitId: unitId || paperInfo.units[0]?.id || '', subtopic: subtopic || '' };
  const [showFrontManager, setShowFrontManager] = useState(false);
  const leafCounts = atLeaf ? countAt(contents, visibleCards, { paper, unitId, subtopic: subtopic || '' }) : null;
  const deckCards = isInstructor ? leafCards.filter(isPublished) : leafCards;

  return (
    <section aria-labelledby="study-heading" className="min-w-0">
      {/* Paper switch, only where both papers share a page */}
      {!lockPaper && (
      <div className="flex flex-wrap items-center gap-2">
        {PAPERS.map((p) => (
          <button
            key={p.id}
            type="button"
            aria-pressed={paper === p.id}
            onClick={() => pickPaper(p.id)}
            className={`min-h-10 rounded-full px-5 py-2 text-sm font-extrabold transition-colors cursor-pointer ${
              paper === p.id ? 'bg-indigo-950 text-white' : 'bg-white text-indigo-950 shadow-sm hover:bg-violet-50'
            }`}
          >
            {p.label}
            <span className={`ms-2 hidden text-xs font-semibold sm:inline ${paper === p.id ? 'text-violet-200' : 'text-slate-500'}`}>
              {p.title}
            </span>
          </button>
        ))}
      </div>
      )}

      {/* Breadcrumb */}
      <nav aria-label="Topic path" className={lockPaper ? '' : 'mt-5'}>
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
              <li className="px-1 text-indigo-950">{p2FolderObj?.label || subtopic}</li>
            </>
          )}
        </ol>
        )}
        <h2 id="study-heading" className="mt-1 text-2xl font-extrabold tracking-tight text-indigo-950 sm:text-3xl">
          {atLeaf ? p2FolderObj?.label || subtopic || unit.name : unit ? unit.name : `${paper}: ${paperInfo.title}`}
        </h2>
      </nav>

      {/* Top-level Flashcard Studio Controls (Create Flashcard, Excel/Word Templates, Import) */}
      {section === 'flashcards' && !atLeaf && isInstructor && flashcardHandlers && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-violet-200 bg-white/80 p-3.5 shadow-xs">
          <div className="flex flex-wrap items-center gap-2">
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
              className="clay-pill-purple inline-flex h-10 items-center gap-1.5 px-5 text-xs font-extrabold cursor-pointer"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Create Flashcard</span>
            </button>
            <button
              type="button"
              onClick={downloadFlashcardSheetsTemplate}
              className="inline-flex h-10 items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 text-xs font-extrabold text-emerald-900 hover:bg-emerald-100 cursor-pointer"
            >
              <span>Excel Template</span>
            </button>
            <button
              type="button"
              onClick={downloadFlashcardWordTemplate}
              className="inline-flex h-10 items-center gap-1.5 rounded-full border border-sky-200 bg-sky-50 px-3.5 text-xs font-extrabold text-sky-900 hover:bg-sky-100 cursor-pointer"
            >
              <span>Word Template</span>
            </button>
            <label className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full border border-violet-200 bg-violet-50 px-3.5 text-xs font-extrabold text-indigo-950 hover:bg-violet-100">
              <span>Import Sheets / Docs</span>
              <input
                type="file"
                accept=".xlsx,.xls,.csv,.docx,.doc,.txt"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  e.target.value = '';
                  if (!f) return;
                  try {
                    const parsed = await parseFlashcardsFromFile(f, { paper });
                    const placed = parsed.map((c) => ({ ...c, ...placementFields(defaultFcTarget), published: false }));
                    flashcardHandlers.onImport(placed, f.name);
                    setShowFrontManager(true);
                  } catch (err) {
                    window.alert(err?.message || 'Could not import flashcards.');
                  }
                }}
                className="visually-hidden"
              />
            </label>
          </div>

          <button
            type="button"
            onClick={() => setShowFrontManager((s) => !s)}
            className="text-xs font-extrabold text-violet-700 hover:underline cursor-pointer"
          >
            {showFrontManager ? 'Hide Flashcard Editor' : `Manage ${paper} Cards (${paperCards.length})`}
          </button>
        </div>
      )}

      {section === 'flashcards' && !atLeaf && isInstructor && flashcardHandlers && showFrontManager && (
        <FlashcardManager
          cards={paperCards}
          placement={defaultFcTarget}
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
                    className={`flex h-full min-h-24 w-full flex-col justify-between gap-2 rounded-2xl border bg-gradient-to-br p-3.5 text-start transition-shadow hover:shadow-md cursor-pointer sm:min-h-32 sm:gap-3 sm:p-5 ${UNIT_TONES[idx % UNIT_TONES.length]}`}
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
                    className={`flex h-full min-h-24 w-full flex-col justify-between gap-2 rounded-2xl border bg-gradient-to-br p-3.5 text-start transition-shadow hover:shadow-md cursor-pointer sm:min-h-32 sm:gap-3 sm:p-5 ${UNIT_TONES[idx % UNIT_TONES.length]}`}
                  >
                    <span>
                      <span className="text-[10px] font-black uppercase tracking-wider text-violet-700 sm:text-xs">Unit {u.numeral}</span>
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
                className={`flex h-full min-h-24 w-full flex-col justify-between gap-2 rounded-2xl border bg-gradient-to-br p-3.5 text-start transition-shadow hover:shadow-md cursor-pointer sm:min-h-28 sm:gap-3 sm:p-5 ${UNIT_TONES[idx % UNIT_TONES.length]}`}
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
            {section === 'flashcards' ? (
              <>
                <FlashcardDeck cards={deckCards} heading={p2FolderObj?.label || subtopic || unit.name} />
                {isInstructor && flashcardHandlers && (
                  <FlashcardManager
                    cards={leafCards}
                    placement={placement}
                    canAdd={Boolean(getUnit(unitId) || p2Topic)}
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
                      onClick={() => onUpload(section, placement)}
                      className="clay-pill-purple inline-flex h-10 items-center gap-1.5 px-4 text-xs font-extrabold cursor-pointer"
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      {sectionInfo.addLabel}
                    </button>
                  </div>
                )}
                {leafItems.length ? (
                  <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3" role="list">
                    {leafItems.map((item) => (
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
                      />
                    ))}
                  </ul>
                ) : (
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
