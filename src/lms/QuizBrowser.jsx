import { ChevronRight, ClipboardCheck, Plus, Trophy } from 'lucide-react';
import ContentCard from './ContentCard';
import { isDailyQuiz } from './DailyQuiz';
import { CORE_TOPICS, LIT_TOPICS, OTHER_TOPIC, PAPER1_TOPIC, folderInfo, foldersOf, quizPlace, topicInfo } from './quizTopics';

const TONES = [
  'from-violet-100 to-white border-violet-200',
  'from-rose-100 to-white border-rose-200',
  'from-amber-100 to-white border-amber-200',
  'from-sky-100 to-white border-sky-200',
  'from-emerald-100 to-white border-emerald-200',
  'from-fuchsia-100 to-white border-fuchsia-200',
];

export const QUIZ_KINDS = [
  { id: 'quizzes', label: 'All Quizzes', icon: ClipboardCheck, addLabel: 'Add quiz here' },
  { id: 'twenty', label: '20-mark quizzes', short: '20M', icon: Trophy, addLabel: 'Add 20-mark quiz here' },
  { id: '50', label: '50 Marks', short: '50M', icon: ClipboardCheck, addLabel: 'Add 50-mark quiz here' },
  { id: '100', label: '100 Marks', short: '100M', icon: ClipboardCheck, addLabel: 'Add 100-mark quiz here' },
  { id: '150', label: '150 Marks', short: '150M', icon: Trophy, addLabel: 'Add 150-mark quiz here' },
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
  const twenty = list.filter(isDailyQuiz).length;
  const normal = list.length - twenty;
  const parts = [normal && `${normal} quiz${normal === 1 ? '' : 'zes'}`, twenty && `${twenty} × 20-mark`].filter(Boolean);
  return parts.length ? parts.join(' • ') : 'Nothing yet';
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
  onUpload,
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
  const kind = QUIZ_KINDS.some((k) => k.id === view.qKind) ? view.qKind : 'quizzes';
  const folders = topic ? foldersOf(topic) : [];
  const atLeaf = topic && (folder || topic === 'other');
  const q = searchQuery.trim().toLowerCase();

  const inTopic = (id) => placed.filter((p) => p.place.topic === id).map((p) => p.c);
  const inFolder = (t, f) => placed.filter((p) => p.place.topic === t && (t === 'other' || p.place.folder === f)).map((p) => p.c);

  const topics = [...LIT_TOPICS, ...CORE_TOPICS, PAPER1_TOPIC, ...(inTopic('other').length ? [OTHER_TOPIC] : [])];

  const leafAll = atLeaf ? inFolder(topic, folder) : [];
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
                <li className="px-1 text-indigo-950">{fInfo.label}</li>
              </>
            )}
          </ol>
        </nav>
      )}

      <h2 id="quiz-browser-heading" className={`${topic ? 'mt-2' : ''} text-2xl font-extrabold text-indigo-950 sm:text-3xl`}>
        {!topic ? 'Quizzes' : atLeaf && fInfo ? `${tInfo?.short} · ${fInfo.label}` : tInfo?.label}
      </h2>

      {/* Main topics */}
      {!topic && (
        <ul className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-3">
          {topics.map((t, i) => (
            <li key={t.id}>
              <button
                type="button"
                onClick={() => onChange({ qTopic: t.id, qFolder: '' })}
                className={`flex h-full min-h-24 w-full flex-col justify-between rounded-2xl border bg-linear-to-br p-4 text-start shadow-xs transition-shadow hover:shadow-md cursor-pointer ${TONES[i % TONES.length]}`}
              >
                <span className="text-base font-extrabold leading-snug text-indigo-950 sm:text-lg">{t.label}</span>
                <span className="mt-2 text-xs font-semibold text-slate-500">{countLine(inTopic(t.id))}</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {/* Genres (or Paper 1 units) */}
      {topic && !atLeaf && (
        <ul className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-3">
          {folders.map((f, i) => (
            <li key={f.id}>
              <button
                type="button"
                onClick={() => onChange({ qFolder: f.id, qKind: 'quizzes' })}
                className={`flex h-full min-h-20 w-full flex-col justify-between rounded-2xl border bg-linear-to-br p-4 text-start shadow-xs transition-shadow hover:shadow-md cursor-pointer ${TONES[i % TONES.length]}`}
              >
                <span className="text-base font-extrabold leading-snug text-indigo-950">{f.label}</span>
                <span className="mt-2 text-xs font-semibold text-slate-500">{countLine(inFolder(topic, f.id))}</span>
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

          {isInstructor && topic !== 'other' && (
            <div className="mt-3">
              <button
                type="button"
                onClick={() => onUpload({ topic, folder, twenty: kind === 'twenty' })}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-violet-700 px-4 text-sm font-extrabold text-white shadow-sm hover:bg-violet-800 cursor-pointer"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                {kindInfo.addLabel}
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
                    onUpdateTimer={isDailyQuiz(item) ? undefined : onUpdateQuizTimer}
                    onSetLayout={isDailyQuiz(item) ? undefined : onSetQuizLayout}
                  />
                );
              })}
            </ul>
          ) : (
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
