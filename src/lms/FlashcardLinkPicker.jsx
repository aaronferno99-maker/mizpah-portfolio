import { useEffect, useMemo, useRef, useState } from 'react';
import { Layers, Search, X } from 'lucide-react';
import { titleText } from './itemTitle';
import { isPublished } from './syllabus';
import { quizPlace, topicInfo, folderInfo } from './quizTopics';
import { LINK_MODES, linkMode, linkedFlashcards, sameTopicCards } from './quizFlashcardLink';

const cardLabel = (c) => (c.question || c.keyword || '').trim();

function placeLabel(card) {
  const p = quizPlace(card);
  const t = topicInfo(p.topic);
  const f = p.folder ? folderInfo(p.topic, p.folder) : null;
  return [t?.short || t?.label, f?.label || p.folder].filter(Boolean).join(' • ');
}

/** Professor control on a quiz card: which flashcards students are asked to practise after the test. */
export function QuizFlashcardLink({ quiz, flashcards = [], onChange }) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const mode = linkMode(quiz);
  const sameCount = sameTopicCards(quiz, flashcards.filter(isPublished)).length;
  const pickedCount = linkedFlashcards(quiz, flashcards).length;
  const id = `fclink-${quiz.id}`;

  return (
    <div>
      <label htmlFor={id} className="mb-1 flex items-center gap-1 text-[11px] font-bold text-slate-500">
        <Layers className="h-3 w-3" aria-hidden="true" />
        After the test, students practise
      </label>
      <div className="flex items-center gap-1.5">
        <select
          id={id}
          value={mode}
          onChange={(e) => {
            const next = e.target.value;
            if (next === 'pick') {
              // Start the pick list from the cards that match today, so nothing is lost
              const start = quiz.linkedCardIds?.length
                ? quiz.linkedCardIds
                : sameTopicCards(quiz, flashcards).map((c) => c.id);
              onChange(quiz.id, { flashcardLink: 'pick', linkedCardIds: start });
              setPickerOpen(start);
            } else {
              onChange(quiz.id, { flashcardLink: next });
            }
          }}
          className="clay-input min-h-9! w-full! rounded-full! py-1! text-xs!"
        >
          {LINK_MODES.map((m) => (
            <option key={m.id} value={m.id}>
              {m.id === 'auto'
                ? `${m.label} (${sameCount} card${sameCount === 1 ? '' : 's'})`
                : m.id === 'pick' && mode === 'pick'
                  ? `${m.label} (${pickedCount})`
                  : m.label}
            </option>
          ))}
        </select>
        {mode === 'pick' && (
          <button
            type="button"
            onClick={() => setPickerOpen(quiz.linkedCardIds || [])}
            className="shrink-0 rounded-full bg-violet-100 px-3 py-1.5 text-[11px] font-extrabold text-violet-800 hover:bg-violet-200 cursor-pointer"
          >
            Choose
          </button>
        )}
      </div>
      {mode !== 'off' && (mode === 'auto' ? sameCount : pickedCount) === 0 && (
        <p className="mt-1 text-[10px] font-semibold text-amber-700">
          No published cards yet. Students see a link to the Flashcards page instead.
        </p>
      )}
      {pickerOpen && (
        <FlashcardLinkPicker
          quiz={quiz}
          initialIds={pickerOpen}
          flashcards={flashcards}
          onClose={() => setPickerOpen(false)}
          onSave={(ids) => {
            onChange(quiz.id, { flashcardLink: 'pick', linkedCardIds: ids });
            setPickerOpen(false);
          }}
        />
      )}
    </div>
  );
}

/** A dialog listing the flashcards with tick boxes. */
function FlashcardLinkPicker({ quiz, initialIds, flashcards, onClose, onSave }) {
  const dialogRef = useRef(null);
  const [chosen, setChosen] = useState(() => new Set(initialIds || []));
  const [scope, setScope] = useState('topic');
  const [query, setQuery] = useState('');

  useEffect(() => {
    const d = dialogRef.current;
    if (d && !d.open) d.showModal();
  }, []);

  const withContent = useMemo(() => flashcards.filter((c) => cardLabel(c)), [flashcards]);
  const topicCards = useMemo(() => sameTopicCards(quiz, withContent), [quiz, withContent]);
  const q = query.trim().toLowerCase();
  const list = (scope === 'topic' ? topicCards : withContent).filter(
    (c) => !q || `${cardLabel(c)} ${c.explanation || ''} ${c.meaning || ''}`.toLowerCase().includes(q)
  );
  const toggle = (cid) =>
    setChosen((prev) => {
      const next = new Set(prev);
      if (next.has(cid)) next.delete(cid);
      else next.add(cid);
      return next;
    });
  const allShownChosen = list.length > 0 && list.every((c) => chosen.has(c.id));

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={`fcpick-title-${quiz.id}`}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className="clay-dialog w-[min(40rem,94vw)]"
    >
      <div className="flex max-h-[85vh] flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 id={`fcpick-title-${quiz.id}`} className="text-lg font-extrabold text-indigo-950">
              Flashcards for this quiz
            </h3>
            <p className="mt-0.5 line-clamp-2 text-xs text-slate-600">{titleText(quiz.title)}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-indigo-950 shadow-sm hover:bg-violet-100 cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <div role="group" aria-label="Which cards to list" className="inline-flex rounded-full bg-violet-50 p-1">
            {[
              { id: 'topic', label: `This sub-topic (${topicCards.length})` },
              { id: 'all', label: `All cards (${withContent.length})` },
            ].map((s) => (
              <button
                key={s.id}
                type="button"
                aria-pressed={scope === s.id}
                onClick={() => setScope(s.id)}
                className={`rounded-full px-3 py-1 text-[11px] font-extrabold cursor-pointer ${
                  scope === s.id ? 'bg-indigo-950 text-white' : 'text-violet-800'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
          <label className="relative min-w-40 flex-1">
            <span className="visually-hidden">Search cards</span>
            <Search className="pointer-events-none absolute start-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search cards"
              className="clay-input min-h-9! w-full! rounded-full! py-1! ps-8! text-xs!"
            />
          </label>
        </div>

        <div className="mt-3 flex items-center justify-between text-[11px] font-bold text-slate-500">
          <span>{chosen.size} chosen</span>
          {list.length > 0 && (
            <button
              type="button"
              onClick={() =>
                setChosen((prev) => {
                  const next = new Set(prev);
                  list.forEach((c) => (allShownChosen ? next.delete(c.id) : next.add(c.id)));
                  return next;
                })
              }
              className="text-violet-800 underline cursor-pointer"
            >
              {allShownChosen ? 'Untick all shown' : 'Tick all shown'}
            </button>
          )}
        </div>

        <ul className="mt-2 min-h-24 flex-1 space-y-1.5 overflow-y-auto pe-1">
          {list.length === 0 && (
            <li className="rounded-xl bg-slate-50 p-4 text-center text-xs font-semibold text-slate-600">
              {withContent.length === 0
                ? 'There are no flashcards yet. Add some on the Flashcards page, then link them here.'
                : scope === 'topic'
                  ? 'No cards in this sub-topic. Switch to "All cards" to pick from other topics.'
                  : 'No cards match your search.'}
            </li>
          )}
          {list.map((c) => (
            <li key={c.id}>
              <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-violet-100 bg-white px-3 py-2 hover:bg-violet-50">
                <input
                  type="checkbox"
                  checked={chosen.has(c.id)}
                  onChange={() => toggle(c.id)}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-violet-700"
                />
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-2 block text-xs font-bold text-indigo-950">{cardLabel(c)}</span>
                  <span className="mt-0.5 flex flex-wrap gap-1.5 text-[10px] font-semibold text-slate-500">
                    <span>{placeLabel(c)}</span>
                    {!isPublished(c) && <span className="rounded-full bg-amber-100 px-1.5 text-amber-900">Draft, students can't see it</span>}
                  </span>
                </span>
              </label>
            </li>
          ))}
        </ul>

        <div className="mt-4 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-white px-4 py-2 text-xs font-extrabold text-slate-700 shadow-sm cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onSave(withContent.filter((c) => chosen.has(c.id)).map((c) => c.id))}
            className="clay-pill-purple px-5 py-2 text-xs font-extrabold cursor-pointer"
          >
            Save {chosen.size} card{chosen.size === 1 ? '' : 's'}
          </button>
        </div>
      </div>
    </dialog>
  );
}
