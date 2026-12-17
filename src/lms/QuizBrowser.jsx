import { ChevronRight, ClipboardCheck, Plus, Trophy } from 'lucide-react';
import ContentCard from './ContentCard';
import FolderShelf, { FolderTrail } from './FolderShelf';
import { childFolders, findFolder, inFolder as inCustomFolder, inFolderDeep, spotKey } from './customFolders';
import { isDailyQuiz } from './DailyQuiz';
import { CORE_TOPICS, LIT_TOPICS, MIXED_FOLDERS, MIXED_TOPIC, OTHER_TOPIC, PAPER1_TOPICS, folderInfo, foldersOf, quizPlace, topicInfo } from './quizTopics';

const TONES = [
  'from-white to-white border-[var(--lms-line)] hover:border-[var(--lms-line-strong)]',
  'from-white to-white border-[var(--lms-line)] hover:border-[var(--lms-line-strong)]',
  'from-white to-white border-[var(--lms-line)] hover:border-[var(--lms-line-strong)]',
  'from-white to-white border-[var(--lms-line)] hover:border-[var(--lms-line-strong)]',
  'from-white to-white border-[var(--lms-line)] hover:border-[var(--lms-line-strong)]',
  'from-white to-white border-[var(--lms-line)] hover:border-[var(--lms-line-strong)]',
];

export const QUIZ_KINDS = [
  { id: 'quizzes', label: 'All Quizzes', short: 'All', icon: ClipboardCheck, addLabel: 'Add quiz here' },
  { id: 'twenty', label: '20 Marks', short: '20 Marks', icon: Trophy, addLabel: 'Add 20-mark quiz here' },
  { id: '50', label: '50 Marks', short: '50 Marks', icon: ClipboardCheck, addLabel: 'Add 50-mark quiz here' },
  { id: '100', label: '100 Marks', short: '100 Marks', icon: ClipboardCheck, addLabel: 'Add 100-mark quiz here' },
  { id: '150', label: '150 Marks', short: '150 Marks', icon: Trophy, addLabel: 'Add 150-mark quiz here' },
  { id: 'weekly', label: 'Weekly Quiz', short: 'Weekly', icon: Trophy, addLabel: 'Add weekly quiz here' },
];

function matchesQuizKind(item, kindId) {
  if (kindId === 'quizzes') return true;
  if (kindId === 'twenty') return isDailyQuiz(item) || Number(item.quizMarks) === 20;
  if (kindId === '50') return Number(item.quizMarks) === 50;
  if (kindId === '100') return Number(item.quizMarks) === 100;
  if (kindId === '150') return Number(item.quizMarks) === 150;
  if (kindId === 'weekly') return Boolean(item.isWeeklyQuiz);
  return true;
}

function countLine(list) {
  if (!list.length) return 'Nothing yet';
  const m20 = list.filter((c) => matchesQuizKind(c, 'twenty')).length;
  const m50 = list.filter((c) => matchesQuizKind(c, '50')).length;
  const m100 = list.filter((c) => matchesQuizKind(c, '100')).length;
  const m150 = list.filter((c) => matchesQuizKind(c, '150')).length;
  const other = list.length - (m20 + m50 + m100 + m150);
  const parts = [
    m20 && `${m20} × 20 Marks`,
    m50 && `${m50} × 50 Marks`,
    m100 && `${m100} × 100 Marks`,
    m150 && `${m150} × 150 Marks`,
    other > 0 && `${other} quiz${other === 1 ? '' : 'zes'}`,
  ].filter(Boolean);
  return parts.length ? parts.join(' • ') : `${list.length} quiz${list.length === 1 ? '' : 'zes'}`;
}

/**
 * Quizzes page: literature (or Paper 1) → genre (or unit) → Quizzes / 20-mark quizzes.
 * view: { qTopic, qFolder, qKind }
 */
export default function QuizBrowser({
  view,
  onChange,
  contents,
  isInstructor,
  currentStudent,
  canTakeFullQuiz = true,
  searchQuery = '',
  onOpenContent,
  onDeleteContent,
  onEditQuiz,
  onMoveQuizFolder,
  onToggleQuizLock,
  onUpdateQuizTimer,
  onSetQuizLayout,
  onSetFlashcardLink,
  flashcards = [],
  onUpload,
  folderApi = null,
}) {
  const now = Date.now();
  const quizzes = contents.filter(
    (c) =>
      c.type === 'quiz' &&
      (isInstructor || (!c.isLocked && (!c.releaseAt || new Date(c.releaseAt).getTime() <= now) && c.published !== false))
  );
  const placed = quizzes.map((c) => ({ c, place: quizPlace(c) }));
  const topic = view.qTopic || '';
  const folder = view.qFolder || '';
  const paperTab = view.qPaper === 'Paper 1' || view.qPaper === 'Mixed' ? view.qPaper : 'Paper 2';
  const kind = QUIZ_KINDS.some((k) => k.id === view.qKind) ? view.qKind : 'quizzes';
  const genres = topic ? foldersOf(topic) : [];
  const atLeaf = topic && (folder || topic === 'other');
  const q = searchQuery.trim().toLowerCase();

  const paperPlaced = placed.filter((p) =>
    paperTab === 'Mixed'
      ? p.place.topic === MIXED_TOPIC.id
      : p.place.topic === MIXED_TOPIC.id
        ? false
        : paperTab === 'Paper 1'
          ? p.c.paper === 'Paper 1' || p.place.topic.startsWith('p1-')
          : p.c.paper !== 'Paper 1' && !p.place.topic.startsWith('p1-')
  );
  const kindFiltered = paperPlaced.filter((p) => matchesQuizKind(p.c, kind));
  const inTopic = (id) => kindFiltered.filter((p) => p.place.topic === id).map((p) => p.c);
  const inFolder = (t, f) => kindFiltered.filter((p) => p.place.topic === t && (t === 'other' || p.place.folder === f)).map((p) => p.c);
  const inFolderAllKinds = (t, f) => placed.filter((p) => p.place.topic === t && (t === 'other' || p.place.folder === f)).map((p) => p.c);

  const paper2Topics = [...LIT_TOPICS, ...CORE_TOPICS];
  const showPaper1 = paperTab === 'Paper 1';
  const showPaper2 = paperTab === 'Paper 2';
  const showMixed = paperTab === 'Mixed';

  // Folders the professor made inside this genre / subtopic
  const folders = folderApi?.folders || [];
  const foldersOn = Boolean(folderApi && atLeaf && topic !== 'other' && folder);
  const spot = foldersOn ? spotKey(topic.startsWith('p1-') ? 'Paper 1' : 'Paper 2', topic, folder) : '';
  const openFolder = foldersOn ? findFolder(folders, view.fid) : null;
  const fid = openFolder && openFolder.area === 'quizzes' && openFolder.spot === spot ? openFolder.id : '';
  const subFolders = foldersOn ? childFolders(folders, 'quizzes', spot, fid) : [];
  const spotAll = atLeaf ? inFolderAllKinds(topic, folder) : [];
  const leafAll = foldersOn ? inCustomFolder(spotAll, folders, 'quizzes', fid) : spotAll;
  const folderCount = (id) => {
    const kids = childFolders(folders, 'quizzes', spot, id).length;
    const n = inFolderDeep(spotAll, folders, 'quizzes', id).filter((c) => matchesQuizKind(c, kind)).length;
    return [kids && `${kids} folder${kids === 1 ? '' : 's'}`, `${n} quiz${n === 1 ? '' : 'zes'}`].filter(Boolean).join(' • ');
  };
  const leafItems = leafAll
    .filter((c) => matchesQuizKind(c, kind))
    .filter((c) => !q || `${c.title} ${c.description || ''}`.toLowerCase().includes(q));
  const kindInfo = QUIZ_KINDS.find((k) => k.id === kind);
  const tInfo = topicInfo(topic);
  const fInfo = folderInfo(topic, folder);

  return (
    <section aria-labelledby="quiz-browser-heading" className="min-w-0">
      {topic && (
        <nav aria-label="Quiz path">
          <ol className="flex flex-wrap items-center gap-1.5 text-sm font-bold text-slate-500">
            <li>
              <button type="button" onClick={() => onChange({ qTopic: '', qFolder: '' })} className="rounded-md px-1 hover:text-violet-700 cursor-pointer">
                All quizzes
              </button>
            </li>
            <li aria-hidden="true">
              <ChevronRight className="h-3.5 w-3.5" />
            </li>
            <li>
              {atLeaf && topic !== 'other' ? (
                <button type="button" onClick={() => onChange({ qFolder: '' })} className="rounded-md px-1 hover:text-violet-700 cursor-pointer">
                  {tInfo?.short}
                </button>
              ) : (
                <span className="px-1 text-indigo-950">{tInfo?.short}</span>
              )}
            </li>
            {atLeaf && fInfo && (
              <>
                <li aria-hidden="true">
                  <ChevronRight className="h-3.5 w-3.5" />
                </li>
                {fid ? (
                  <li>
                    <button type="button" onClick={() => onChange({ fid: '' })} className="rounded-md px-1 hover:text-violet-700 cursor-pointer">
                      {fInfo.label}
                    </button>
                  </li>
                ) : (
                  <li className="px-1 text-indigo-950">{fInfo.label}</li>
                )}
              </>
            )}
            {fid && <FolderTrail folders={folders} folderId={fid} onOpen={(id) => onChange({ fid: id })} />}
          </ol>
        </nav>
      )}

      <div className={`${topic ? 'mt-2' : ''} space-y-4`}>
        <h2 id="quiz-browser-heading" className="lms-title text-3xl sm:text-4xl">
          {!topic ? 'Quizzes' : fid ? openFolder.name : atLeaf && fInfo ? `${tInfo?.short} · ${fInfo.label}` : tInfo?.label}
        </h2>

        {/* Paper 1 & Paper 2 tabs with Create Quiz on the same row */}
        {!topic && (
          <div className="flex flex-wrap items-stretch gap-3">
            <div
              role="tablist"
              aria-label="Filter by Paper"
              className="grid flex-1 grid-cols-3 gap-3 sm:max-w-3xl"
            >
              {[
                { id: 'Paper 1', label: 'Paper 1', sub: 'Teaching & Research Aptitude' },
                { id: 'Paper 2', label: 'Paper 2', sub: 'English Literature & Theory' },
                { id: 'Mixed', label: 'Mixed Quiz', sub: 'Paper 1 + 2 · Revision, Pre-test' },
              ].map((p) => {
                const active = paperTab === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => onChange({ qPaper: p.id })}
                    className={`flex flex-col items-start rounded-2xl border-2 px-5 py-3.5 text-left transition cursor-pointer ${
                      active
                        ? 'border-indigo-950 bg-indigo-950 text-white shadow-md'
                        : 'border-violet-200 bg-white text-indigo-950 hover:bg-violet-50'
                    }`}
                  >
                    <span className="text-lg font-black tracking-tight">{p.label}</span>
                    <span className={`line-clamp-2 text-xs font-semibold ${active ? 'text-violet-200' : 'text-slate-500'}`}>
                      {p.sub}
                    </span>
                  </button>
                );
              })}
            </div>

            {isInstructor && (
              <div className="flex w-full items-center sm:w-auto">
                <button
                  type="button"
                  onClick={() =>
                    onUpload({
                      topic: paperTab === 'Paper 1' ? PAPER1_TOPICS[0].id : paperTab === 'Mixed' ? MIXED_TOPIC.id : LIT_TOPICS[0].id,
                      folder:
                        paperTab === 'Paper 1'
                          ? foldersOf(PAPER1_TOPICS[0].id)[0]?.id || ''
                          : paperTab === 'Mixed'
                            ? MIXED_FOLDERS[0].id
                            : foldersOf(LIT_TOPICS[0].id)[0]?.id || '',
                      twenty: kind === 'twenty',
                    })
                  }
                  className="clay-pill-purple inline-flex min-h-12 w-full items-center justify-center gap-2 px-7 py-3 text-base font-extrabold shadow-md cursor-pointer sm:w-auto"
                >
                  <Plus className="h-5 w-5" aria-hidden="true" />
                  <span>Create Quiz</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Marks Filter Bar at Top Level for easy tracking */}
      {!topic && (
        <div role="tablist" aria-label="Filter quizzes by marks" className="mt-3 flex flex-wrap gap-2">
          {QUIZ_KINDS.map((k) => {
            const Icon = k.icon;
            const active = kind === k.id;
            const n = paperPlaced.filter((p) => matchesQuizKind(p.c, k.id)).length;
            return (
              <button
                key={k.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onChange({ qKind: k.id })}
                className={`inline-flex min-h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-extrabold cursor-pointer ${
                  active ? 'bg-violet-700 text-white shadow-sm' : 'bg-white text-indigo-950 border border-violet-200 hover:bg-violet-50'
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{k.label}</span>
                <span className={`rounded-full px-1.5 text-[10px] ${active ? 'bg-white/20' : 'bg-violet-100 text-violet-800'}`}>
                  {n}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Main topics grouped by Paper 1 & Paper 2 */}
      {!topic && (
        <div className="mt-5 space-y-6">
          {showPaper1 && (
            <div>
              <div className="mb-2.5 flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-violet-800">
                  Paper 1 — 10 Units (Teaching &amp; Research Aptitude)
                </h3>
              </div>
              <ul className="grid grid-cols-2 gap-3 lg:grid-cols-3">
                {PAPER1_TOPICS.map((t, i) => (
                  <li key={t.id}>
                    <button
                      type="button"
                      onClick={() => onChange({ qTopic: t.id, qFolder: '' })}
                      className={`flex h-full min-h-24 w-full flex-col justify-between rounded-2xl border bg-linear-to-br p-4 text-start shadow-xs transition-colors cursor-pointer ${TONES[i % TONES.length]}`}
                    >
                      <span className="text-base font-extrabold leading-snug text-indigo-950 sm:text-lg">
                        {t.label}
                      </span>
                      <span className="mt-2 text-xs font-semibold text-slate-500">
                        {countLine(inTopic(t.id))}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {showPaper2 && (
            <div>
              <div className="mb-2.5 flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-rose-800">
                  Paper 2 — English Literature, Theory &amp; Pedagogy
                </h3>
              </div>
              <ul className="grid grid-cols-2 gap-3 lg:grid-cols-3">
                {paper2Topics.map((t, i) => (
                  <li key={t.id}>
                    <button
                      type="button"
                      onClick={() => onChange({ qTopic: t.id, qFolder: '' })}
                      className={`flex h-full min-h-24 w-full flex-col justify-between rounded-2xl border bg-linear-to-br p-4 text-start shadow-xs transition-colors cursor-pointer ${TONES[(i + 1) % TONES.length]}`}
                    >
                      <span className="text-base font-extrabold leading-snug text-indigo-950 sm:text-lg">{t.label}</span>
                      <span className="mt-2 text-xs font-semibold text-slate-500">{countLine(inTopic(t.id))}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {showMixed && (
            <div>
              <div className="mb-2.5 flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-emerald-800">
                  Mixed Quiz — Paper 1 &amp; Paper 2 together
                </h3>
              </div>
              <ul className="grid grid-cols-2 gap-3 lg:grid-cols-3">
                {foldersOf(MIXED_TOPIC.id).map((f, i) => (
                  <li key={f.id}>
                    <button
                      type="button"
                      onClick={() => onChange({ qTopic: MIXED_TOPIC.id, qFolder: f.id })}
                      className={`flex h-full min-h-24 w-full flex-col justify-between rounded-2xl border bg-linear-to-br p-4 text-start shadow-xs transition-colors cursor-pointer ${TONES[(i + 4) % TONES.length]}`}
                    >
                      <span className="text-base font-extrabold leading-snug text-indigo-950 sm:text-lg">{f.label}</span>
                      <span className="mt-2 text-xs font-semibold text-slate-500">{countLine(inFolder(MIXED_TOPIC.id, f.id))}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {!showMixed && inTopic('other').length > 0 && (
            <div>
              <h3 className="mb-2.5 text-sm font-extrabold text-slate-600">
                Other Quizzes
              </h3>
              <ul className="grid grid-cols-2 gap-3 lg:grid-cols-3">
                <li>
                  <button
                    type="button"
                    onClick={() => onChange({ qTopic: OTHER_TOPIC.id, qFolder: '' })}
                    className={`flex h-full min-h-24 w-full flex-col justify-between rounded-2xl border bg-linear-to-br p-4 text-start shadow-xs transition-colors cursor-pointer ${TONES[1]}`}
                  >
                    <span className="text-base font-extrabold leading-snug text-indigo-950 sm:text-lg">{OTHER_TOPIC.label}</span>
                    <span className="mt-2 text-xs font-semibold text-slate-500">{countLine(inTopic(OTHER_TOPIC.id))}</span>
                  </button>
                </li>
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Genres (or Paper 1 units) */}
      {topic && !atLeaf && (
        <ul className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-3">
          {genres.map((f, i) => (
            <li key={f.id}>
              <button
                type="button"
                onClick={() => onChange({ qFolder: f.id, qKind: kind })}
                className={`flex h-full min-h-20 w-full flex-col justify-between rounded-2xl border bg-linear-to-br p-4 text-start shadow-xs transition-colors cursor-pointer ${TONES[i % TONES.length]}`}
              >
                <span className="text-base font-extrabold leading-snug text-indigo-950">{f.label}</span>
                <span className="mt-2 text-xs font-semibold text-slate-500">{countLine(inFolderAllKinds(topic, f.id))}</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {/* The two folders in a genre: Quizzes and 20-mark quizzes */}
      {atLeaf && (
        <div className="mt-4">
          <div role="tablist" aria-label="Quiz folders" className="flex flex-wrap gap-2">
            {QUIZ_KINDS.map((k) => {
              const Icon = k.icon;
              const active = kind === k.id;
              const n = leafAll.filter((c) => matchesQuizKind(c, k.id)).length;
              return (
                <button
                  key={k.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onChange({ qKind: k.id })}
                  className={`inline-flex min-h-11 items-center justify-center gap-2 whitespace-nowrap rounded-2xl px-4 text-sm font-extrabold cursor-pointer ${
                    active ? 'bg-indigo-950 text-white' : 'bg-white text-indigo-950 shadow-sm hover:bg-violet-50'
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {k.short ? (
                    <>
                      <span className="sm:hidden">{k.short}</span>
                      <span className="hidden sm:inline">{k.label}</span>
                    </>
                  ) : (
                    k.label
                  )}
                  <span className={`rounded-full px-1.5 text-[11px] ${active ? 'bg-white/20' : 'bg-violet-100 text-violet-800'}`}>{n}</span>
                </button>
              );
            })}
          </div>

          {foldersOn && (
            <div className="mt-5">
              <FolderShelf
                folders={folders}
                area="quizzes"
                spot={spot}
                folderId={fid}
                isInstructor={isInstructor}
                title={fid ? `Sub-folders in ${openFolder.name}` : `Folders in ${fInfo?.label || folder}`}
                countOf={folderCount}
                onOpen={(id) => onChange({ fid: id })}
                onCreate={folderApi.onCreate && ((name, parentId) => folderApi.onCreate({ name, area: 'quizzes', spot, parentId }))}
                onRename={folderApi.onRename}
                onDelete={folderApi.onDelete}
              />
            </div>
          )}

          {isInstructor && foldersOn && (
            <div className="mt-2 flex justify-end">
              <button
                type="button"
                onClick={() => onUpload({ topic, folder, twenty: kind === 'twenty', folderId: fid })}
                className="clay-pill-purple inline-flex h-10 items-center gap-1.5 px-4 text-xs font-extrabold cursor-pointer"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                {fid ? `Add quiz to ${openFolder.name}` : kindInfo.addLabel}
              </button>
            </div>
          )}

          {leafItems.length ? (
            <ul className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {leafItems.map((item) => {
                const isFull = Boolean(item.isFullQuiz || Number(item.quizMarks) >= 100);
                return (
                  <ContentCard
                    key={item.id}
                    item={item}
                    isInstructor={isInstructor}
                    prevQuiz={currentStudent?.quizResults?.[item.id]}
                    isCompleted={currentStudent?.completedIds?.includes(item.id)}
                    fullQuizLocked={!isInstructor && isFull && !canTakeFullQuiz}
                    onOpen={onOpenContent}
                    onDelete={onDeleteContent}
                    onEdit={onEditQuiz}
                    onMoveQuizFolder={onMoveQuizFolder}
                    onToggleLock={onToggleQuizLock}
                    onUpdateTimer={onUpdateQuizTimer}
                    onSetLayout={onSetQuizLayout}
                    folderArea={foldersOn ? 'quizzes' : ''}
                    folders={folders}
                    onMoveToFolder={folderApi?.onMoveItem}
                    flashcards={flashcards}
                    onSetFlashcardLink={onSetFlashcardLink}
                  />
                );
              })}
            </ul>
          ) : subFolders.length > 0 && !fid ? null : (
            <div className="fc-empty mt-4">
              <p className="text-base font-extrabold text-indigo-950">No {kindInfo.label.toLowerCase()} here yet</p>
              <p className="mt-1 text-sm text-slate-600">
                {isInstructor ? 'Use the button above to add one.' : 'Check back soon, your professor will add them here.'}
              </p>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
