import { useEffect, useState } from 'react';
import { ClipboardCheck, Edit3, FileText, Lock, Play, Presentation, Trash2, Unlock, Video } from 'lucide-react';
import FolderSelect from './FolderSelect';
import { QuizFlashcardLink } from './FlashcardLinkPicker';
import PlacementSelect from './PlacementSelect';
import { splitQuizTitle } from './quizTitle';
import { CORE_TOPICS, LIT_TOPICS, PAPER1_TOPICS, foldersOf, quizPlace } from './quizTopics';

function badgeFor(type) {
  if (type === 'quiz') return { bg: 'linear-gradient(135deg, #f472b6, #db2777)', icon: ClipboardCheck };
  if (type === 'video') return { bg: 'linear-gradient(135deg, #60a5fa, #2563eb)', icon: Video };
  if (type === 'ppt') return { bg: 'linear-gradient(135deg, #fb923c, #ea580c)', icon: Presentation };
  return { bg: 'linear-gradient(135deg, #a78bfa, #7c3aed)', icon: FileText };
}

function openLabel(item, prevQuiz) {
  if (item.type === 'quiz') return prevQuiz ? 'Review / Retake' : 'Take test';
  if (item.type === 'material') return 'Open flipbook';
  if (item.type === 'ppt') return 'Open slides';
  return 'Watch';
}

/** One quiz, material or video in a topic's list. */
export default function ContentCard({
  item,
  isInstructor,
  prevQuiz,
  isCompleted,
  fullQuizLocked = false,
  onOpen,
  onDelete,
  onEdit,
  onToggleLock,
  onUpdateTimer,
  onMove,
  onMoveQuizFolder,
  onSetLayout,
  folderArea = '',
  folders = [],
  onMoveToFolder,
  flashcards,
  onSetFlashcardLink,
}) {
  const badge = badgeFor(item.type);
  const Icon = badge.icon;
  const { number, topic } = item.type === 'quiz' ? splitQuizTitle(item.title) : { number: '', topic: item.title };
  const quizMarks = item.quizMarks || (item.daily ? 20 : null);
  const qPlace = item.type === 'quiz' ? quizPlace(item) : null;
  const allQuizTopics =
    item.paper === 'Paper 1' || qPlace?.topic?.startsWith('p1-')
      ? PAPER1_TOPICS
      : [...LIT_TOPICS, ...CORE_TOPICS];
  const [draftTopic, setDraftTopic] = useState(qPlace?.topic || 'british');
  const [draftFolder, setDraftFolder] = useState(qPlace?.folder || '');

  useEffect(() => {
    if (!qPlace) return;
    setDraftTopic(qPlace.topic);
    setDraftFolder(qPlace.folder);
  }, [qPlace?.topic, qPlace?.folder]);

  const moveChanged = qPlace && (draftTopic !== qPlace.topic || draftFolder !== qPlace.folder);

  return (
    <li className="flex min-w-0 flex-col justify-between gap-3 rounded-2xl border border-violet-200/80 bg-white p-4 shadow-xs transition-shadow hover:shadow-md">
      <div className="space-y-3">
        <div className="flex items-start gap-3">
          <div
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-white shadow-md"
            style={{ background: badge.bg }}
          >
            <Icon className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            {number && <p className="mb-1 text-xs font-bold text-violet-700">{number}</p>}
            <h4 className="lms-item-title">{topic}</h4>
            {item.description && (
              <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-600">{item.description}</p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="rounded-full bg-violet-100 px-2.5 py-0.5 text-[11px] font-extrabold text-violet-800">
            {item.paper}
          </span>
          {item.type === 'quiz' && quizMarks && (
            <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-[11px] font-extrabold text-indigo-900">
              {quizMarks} Marks
            </span>
          )}
          {item.isWeeklyQuiz && (
            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-900">
              Weekly Quiz
            </span>
          )}
          {item.isPreTest && (
            <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-extrabold text-rose-900">
              150M Pre-Test
            </span>
          )}
          {item.duration && (
            <span className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 font-mono text-[11px] font-bold text-slate-600">
              {item.duration}
            </span>
          )}
          {item.type === 'quiz' && item.questions?.length ? (
            <span className="rounded-full bg-amber-100/80 px-2.5 py-0.5 text-[11px] font-bold text-amber-900">
              {item.questions.length} questions
            </span>
          ) : null}
          {prevQuiz && (
            <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
              Scored {prevQuiz.correctCount ?? 0}/{prevQuiz.total ?? item.questions?.length ?? 0} ({prevQuiz.pct}%)
            </span>
          )}
          {!prevQuiz && isCompleted && (
            <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">Done</span>
          )}
          {item.isLocked && (
            <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-bold text-rose-800">Locked</span>
          )}
        </div>

        {isInstructor && item.type === 'quiz' && onSetLayout && (
          <div>
            <label htmlFor={`layout-${item.id}`} className="mb-1 block text-[11px] font-bold text-slate-500">
              Students take it in
            </label>
            <select
              id={`layout-${item.id}`}
              value={
                item.quizLayout ||
                (item.daily
                  ? 'twenty'
                  : Number(item.quizMarks) === 50
                    ? 'fifty'
                    : Number(item.quizMarks) === 150
                      ? 'onefifty'
                    : Number(item.quizMarks) >= 100
                      ? 'hundred'
                      : item.examLayout === false
                        ? 'simple'
                        : 'exam')
              }
              onChange={(e) => onSetLayout(item.id, e.target.value)}
              className="clay-input min-h-9! w-full! rounded-full! py-1! text-xs!"
            >
              <option value="exam">UGC NET exam layout</option>
              <option value="simple">Simple layout</option>
              <option value="twenty">20-Marks Style (Chalkboard)</option>
              <option value="fifty">50-Marks Style (Quiz Time!)</option>
              <option value="hundred">100-Marks Style (Full Mock)</option>
              <option value="onefifty">150-Marks Style (Full Mock / Pre-Test)</option>
            </select>
          </div>
        )}

        {isInstructor && item.type === 'quiz' && onSetFlashcardLink && (
          <QuizFlashcardLink quiz={item} flashcards={flashcards || []} onChange={onSetFlashcardLink} />
        )}

        {isInstructor && item.type === 'quiz' && onMoveQuizFolder && qPlace && (
          <div className="space-y-1.5">
            <div className="grid grid-cols-2 gap-1.5">
              <div>
                <label htmlFor={`qtopic-${item.id}`} className="mb-1 block text-[10px] font-bold text-slate-500">
                  Subject
                </label>
                <select
                  id={`qtopic-${item.id}`}
                  value={draftTopic}
                  onChange={(e) => {
                    const nextT = e.target.value;
                    const nextF = foldersOf(nextT)[0]?.id || '';
                    setDraftTopic(nextT);
                    setDraftFolder(nextF);
                  }}
                  className="clay-input min-h-9! w-full! rounded-full! py-1! text-xs!"
                >
                  {allQuizTopics.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor={`qfolder-${item.id}`} className="mb-1 block text-[10px] font-bold text-slate-500">
                  Move Sub-topic
                </label>
                <select
                  id={`qfolder-${item.id}`}
                  value={draftFolder}
                  onChange={(e) => setDraftFolder(e.target.value)}
                  className="clay-input min-h-9! w-full! rounded-full! py-1! text-xs!"
                >
                  {foldersOf(draftTopic).map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                disabled={!moveChanged}
                onClick={() => onMoveQuizFolder(item.id, { topic: draftTopic, folder: draftFolder })}
                className={`rounded-full px-3.5 py-1 text-[11px] font-extrabold transition ${
                  moveChanged
                    ? 'bg-indigo-950 text-white hover:bg-violet-800 cursor-pointer shadow-xs'
                    : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                }`}
              >
                Move
              </button>
            </div>
          </div>
        )}

        {isInstructor && folderArea && onMoveToFolder && (
          <FolderSelect
            id={`folder-${item.id}`}
            item={item}
            area={folderArea}
            folders={folders}
            onChange={(fid) => onMoveToFolder(item.id, fid)}
          />
        )}

        {isInstructor && onMove && item.type !== 'quiz' && (
          <div>
            <label htmlFor={`move-${item.id}`} className="mb-1 block text-[11px] font-bold text-slate-500">
              Topic
            </label>
            <PlacementSelect id={`move-${item.id}`} item={item} onChange={(place) => onMove(item.id, place)} className="w-full!" />
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-violet-100 pt-3">
        {isInstructor && item.type === 'quiz' && (
          <div className="flex items-center gap-1">
            {onUpdateTimer && (
              <>
              <label className="visually-hidden" htmlFor={`timer-${item.id}`}>
                Timer minutes for {item.title}
              </label>
              <input
                id={`timer-${item.id}`}
                type="number"
                min={1}
                max={180}
                value={item.timerMinutes || 10}
                onChange={(e) => onUpdateTimer(item.id, e.target.value)}
                title="Quiz timer (minutes)"
                className="clay-input min-h-8! w-14! rounded-full! px-2! py-1! text-center text-xs!"
              />
              </>
            )}
            <button
              type="button"
              onClick={() => onToggleLock(item.id)}
              title={item.isLocked ? 'Release quiz now' : 'Lock quiz'}
              aria-label={item.isLocked ? 'Release quiz now' : 'Lock quiz'}
              className={`flex h-9 w-9 items-center justify-center rounded-full shadow-sm cursor-pointer ${
                item.isLocked ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'
              }`}
            >
              {item.isLocked ? <Lock className="h-3.5 w-3.5" aria-hidden="true" /> : <Unlock className="h-3.5 w-3.5" aria-hidden="true" />}
            </button>
          </div>
        )}

        <div className="ms-auto flex items-center gap-1.5">
          {!isInstructor && fullQuizLocked ? (
            <span
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-rose-100 px-3.5 text-xs font-extrabold text-rose-800"
              title="Complete the Weekly Quiz or ask Admin to unlock this Full Quiz"
            >
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Locked (Complete Weekly Quiz)</span>
            </span>
          ) : (
            <button
              type="button"
              onClick={() => onOpen(item)}
              className="flex h-9 items-center gap-1.5 rounded-full bg-violet-700 px-4 text-xs font-extrabold text-white shadow-sm hover:bg-violet-800 cursor-pointer"
            >
              <Play className="h-3.5 w-3.5 fill-white" aria-hidden="true" />
              <span>{openLabel(item, prevQuiz)}</span>
            </button>
          )}
          {isInstructor && item.type === 'quiz' && onEdit && (
            <button
              type="button"
              onClick={() => onEdit(item)}
              title={`Edit ${item.title}`}
              aria-label={`Edit ${item.title}`}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-amber-100 text-amber-900 hover:bg-amber-200 cursor-pointer"
            >
              <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
          {isInstructor && (
            <button
              type="button"
              onClick={() => onDelete(item.id)}
              aria-label={`Delete ${item.title}`}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-rose-600 shadow-sm hover:bg-rose-50 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </li>
  );
}
