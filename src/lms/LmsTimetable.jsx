import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  Eye,
  EyeOff,
  Layers,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  Users,
  Video,
  X,
} from 'lucide-react';
import {
  MANUAL_KINDS,
  buildAutoEntries,
  dateKey,
  kindInfo,
  mergeEntries,
  readSaved,
  toSaved,
} from './timetableEntries';
import { splitQuizTitle } from './quizTitle';

const KIND_STYLE = {
  class: { icon: Users, bar: 'bg-emerald-400', chip: 'bg-emerald-100 text-emerald-900' },
  live: { icon: Video, bar: 'bg-rose-400', chip: 'bg-rose-100 text-rose-900' },
  quiz: { icon: ClipboardCheck, bar: 'bg-violet-400', chip: 'bg-violet-100 text-violet-900' },
  flashcards: { icon: Layers, bar: 'bg-amber-400', chip: 'bg-amber-100 text-amber-900' },
  revision: { icon: BookOpen, bar: 'bg-sky-400', chip: 'bg-sky-100 text-sky-900' },
};

const FILTERS = [
  { id: 'all', label: 'All', kinds: null },
  { id: 'classes', label: 'Classes', kinds: ['class', 'live'] },
  { id: 'quiz', label: 'Quizzes', kinds: ['quiz'] },
  { id: 'flashcards', label: 'Flashcards', kinds: ['flashcards'] },
  { id: 'revision', label: 'Revision', kinds: ['revision'] },
];

function safeLink(url) {
  const v = String(url || '').trim();
  return /^https?:\/\//i.test(v) ? v : '';
}

function dayHeading(key, todayKey) {
  const d = new Date(`${key}T00:00:00`);
  const label = d.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  if (key === todayKey) return { lead: 'Today', label };
  if (key === dateKey(tomorrow)) return { lead: 'Tomorrow', label };
  if (key === dateKey(yesterday)) return { lead: 'Yesterday', label };
  return { lead: '', label };
}

function formatTime(t) {
  if (!t) return '';
  const [h, m] = t.split(':').map(Number);
  const d = new Date();
  d.setHours(h, m || 0, 0, 0);
  return d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
}

function newManual(todayKey) {
  return {
    source: 'manual',
    id: `tt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    kind: 'class',
    title: '',
    date: todayKey,
    time: '',
    paper: '',
    link: '',
    note: '',
  };
}

export default function LmsTimetable({
  timetable = [],
  contents = [],
  flashcards = [],
  isInstructor = false,
  currentStudent = null,
  onUpdateTimetable,
  onOpenContent,
  onOpenFlashcard,
  onMarkTimetableSeen,
}) {
  const todayKey = dateKey(new Date());
  const [when, setWhen] = useState('upcoming'); // 'upcoming' | 'past'
  const [filter, setFilter] = useState('all');
  const [paper, setPaper] = useState('all');
  const [showHidden, setShowHidden] = useState(false);
  const [editing, setEditing] = useState(null); // { key, draft } ; key 'new' for a new entry
  const [undo, setUndo] = useState(null);

  const autoEntries = useMemo(() => buildAutoEntries(contents, flashcards), [contents, flashcards]);
  const saved = useMemo(() => readSaved(timetable, autoEntries), [timetable, autoEntries]);
  const entries = useMemo(
    () => mergeEntries(autoEntries, saved.manual, saved.overrides),
    [autoEntries, saved]
  );

  const contentById = useMemo(() => new Map(contents.map((c) => [c.id, c])), [contents]);
  const cardById = useMemo(() => new Map(flashcards.map((f) => [f.id, f])), [flashcards]);
  const completed = useMemo(() => new Set(currentStudent?.completedIds || []), [currentStudent?.completedIds]);
  const seen = currentStudent?.timetableSeenAt || {};
  const results = currentStudent?.quizResults || {};

  const hiddenCount = entries.filter((e) => e.hidden).length;

  const visible = useMemo(() => {
    const kinds = FILTERS.find((f) => f.id === filter)?.kinds;
    return entries.filter((e) => {
      if (e.hidden && !(isInstructor && showHidden)) return false;
      if (kinds && !kinds.includes(e.kind)) return false;
      if (paper !== 'all' && e.paper && e.paper !== paper) return false;
      return true;
    });
  }, [entries, filter, paper, isInstructor, showHidden]);

  const upcoming = visible.filter((e) => e.date >= todayKey);
  const past = visible.filter((e) => e.date < todayKey).reverse();
  const shown = when === 'upcoming' ? upcoming : past;

  const isTodo = (e) => !isInstructor && e.kind === 'quiz' && e.itemId && !completed.has(e.itemId);
  const pastTodo = isInstructor ? 0 : past.filter(isTodo).length;

  const days = useMemo(() => {
    const map = new Map();
    for (const e of shown) {
      if (!map.has(e.date)) map.set(e.date, []);
      map.get(e.date).push(e);
    }
    if (when === 'past') for (const list of map.values()) list.reverse();
    return [...map.entries()];
  }, [shown, when]);

  // ---- saving -------------------------------------------------------------

  const commit = (manual, overrides) => {
    setUndo(timetable);
    onUpdateTimetable(toSaved(manual, overrides, autoEntries));
  };

  const setOverride = (key, patch) => {
    const overrides = new Map(saved.overrides);
    const next = { source: 'override', key, ...(overrides.get(key) || {}), ...patch };
    for (const f of ['date', 'time', 'title', 'note']) if (next[f] === undefined) delete next[f];
    if (!next.hidden) delete next.hidden;
    const meaningful = ['date', 'time', 'title', 'note', 'hidden'].some((f) => f in next);
    if (meaningful) overrides.set(key, next);
    else overrides.delete(key);
    commit(saved.manual, overrides);
  };

  const saveEdit = (e) => {
    e.preventDefault();
    const { key, draft } = editing;
    if (draft.source === 'manual') {
      const clean = { ...draft, title: draft.title.trim(), link: safeLink(draft.link), note: draft.note.trim() };
      const exists = saved.manual.some((m) => m.id === clean.id);
      const manual = exists ? saved.manual.map((m) => (m.id === clean.id ? clean : m)) : [...saved.manual, clean];
      commit(manual, saved.overrides);
    } else {
      const auto = autoEntries.find((a) => a.key === key);
      setOverride(key, {
        date: draft.date && draft.date !== auto?.date ? draft.date : undefined,
        time: draft.time !== (auto?.time || '') ? draft.time : undefined,
        title: draft.title.trim() && draft.title.trim() !== auto?.title ? draft.title.trim() : undefined,
        note: draft.note.trim() || undefined,
      });
    }
    setEditing(null);
  };

  const removeEntry = (entry) => {
    if (entry.source === 'manual') {
      commit(saved.manual.filter((m) => m.id !== entry.id), saved.overrides);
    } else {
      setOverride(entry.key, { hidden: !entry.hidden });
    }
    setEditing(null);
  };

  const resetEntry = (entry) => {
    const overrides = new Map(saved.overrides);
    overrides.delete(entry.key);
    commit(saved.manual, overrides);
    setEditing(null);
  };

  const startEdit = (entry) =>
    setEditing({
      key: entry.key,
      draft: {
        ...entry,
        time: entry.time || '',
        note: entry.note || '',
        link: entry.link || '',
        paper: entry.paper || '',
      },
    });

  // ---- opening an entry -----------------------------------------------------

  const openEntry = (entry) => {
    if (entry.kind === 'flashcards' && entry.flashcardId) {
      const card = cardById.get(entry.flashcardId);
      if (card && onOpenFlashcard) onOpenFlashcard(card);
      return;
    }
    const item = entry.itemId ? contentById.get(entry.itemId) : null;
    if (!item) return;
    if (!isInstructor && onMarkTimetableSeen) onMarkTimetableSeen(item.id);
    onOpenContent(item);
  };

  const actionFor = (entry) => {
    if (entry.source === 'manual') {
      const link = safeLink(entry.link);
      if (!link) return null;
      return { href: link, label: entry.kind === 'live' ? 'Join' : 'Open link' };
    }
    if (entry.kind === 'quiz') {
      if (isInstructor) return { onClick: () => openEntry(entry), label: 'Preview' };
      return { onClick: () => openEntry(entry), label: completed.has(entry.itemId) ? 'Review' : 'Start' };
    }
    return { onClick: () => openEntry(entry), label: 'Open' };
  };

  // ---- rendering ----------------------------------------------------------

  const renderForm = () => {
    const { key, draft } = editing;
    const isManual = draft.source === 'manual';
    const isNew = key === 'new';
    const set = (patch) => setEditing((s) => ({ ...s, draft: { ...s.draft, ...patch } }));
    const labelCls = 'mb-1 block text-xs font-bold text-slate-600';
    const inputCls = 'clay-input min-h-10! py-1.5! text-sm!';

    return (
      <motion.form
        initial={{ opacity: 0, height: 0 }}
        animate={{ opacity: 1, height: 'auto' }}
        exit={{ opacity: 0, height: 0 }}
        onSubmit={saveEdit}
        className="overflow-hidden"
      >
        <div className="mt-2 space-y-3 rounded-2xl border-2 border-violet-200 bg-white p-4">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-sm font-extrabold text-indigo-950">
              {isNew ? 'Add to timetable' : isManual ? 'Edit entry' : `Change “${draft.title}”`}
            </h4>
            <button
              type="button"
              onClick={() => setEditing(null)}
              aria-label="Close"
              className="rounded-full p-1 text-slate-500 hover:bg-slate-100 cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {!isManual && (
            <p className="text-xs text-slate-500">
              This was added automatically when you published it. Change the day, time or name here; the {kindInfo(draft.kind).label.toLowerCase()} itself stays as it is.
            </p>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            {isManual && (
              <div>
                <label htmlFor="tt-kind" className={labelCls}>What is it?</label>
                <select id="tt-kind" value={draft.kind} onChange={(e) => set({ kind: e.target.value })} className={inputCls}>
                  {MANUAL_KINDS.map((k) => (
                    <option key={k} value={k}>{kindInfo(k).label}</option>
                  ))}
                </select>
              </div>
            )}
            <div className={isManual ? '' : 'sm:col-span-2'}>
              <label htmlFor="tt-title" className={labelCls}>Title</label>
              <input
                id="tt-title"
                type="text"
                required={isManual}
                value={draft.title}
                onChange={(e) => set({ title: e.target.value })}
                placeholder={isManual ? 'e.g. The Waste Land, part 2' : ''}
                className={inputCls}
              />
            </div>
            <div>
              <label htmlFor="tt-date" className={labelCls}>Day</label>
              <input id="tt-date" type="date" required value={draft.date} onChange={(e) => set({ date: e.target.value })} className={inputCls} />
            </div>
            <div>
              <label htmlFor="tt-time" className={labelCls}>Time (optional)</label>
              <input id="tt-time" type="time" value={draft.time} onChange={(e) => set({ time: e.target.value })} className={inputCls} />
            </div>
            {isManual && (
              <div>
                <label htmlFor="tt-paper" className={labelCls}>Paper</label>
                <select id="tt-paper" value={draft.paper} onChange={(e) => set({ paper: e.target.value })} className={inputCls}>
                  <option value="">Both papers</option>
                  <option value="Paper 1">Paper 1</option>
                  <option value="Paper 2">Paper 2</option>
                </select>
              </div>
            )}
            {isManual && (
              <div>
                <label htmlFor="tt-link" className={labelCls}>Class link (optional)</label>
                <input
                  id="tt-link"
                  type="url"
                  value={draft.link}
                  onChange={(e) => set({ link: e.target.value })}
                  placeholder="https://meet.google.com/…"
                  className={inputCls}
                />
              </div>
            )}
            <div className="sm:col-span-2">
              <label htmlFor="tt-note" className={labelCls}>Note for students (optional)</label>
              <input
                id="tt-note"
                type="text"
                value={draft.note}
                onChange={(e) => set({ note: e.target.value })}
                placeholder="e.g. Read the poem before class"
                className={inputCls}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex flex-wrap gap-2">
              {!isNew && (
                <button
                  type="button"
                  onClick={() => removeEntry(draft)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-3.5 py-1.5 text-xs font-bold text-rose-800 hover:bg-rose-100 cursor-pointer"
                >
                  {isManual ? <Trash2 className="h-3.5 w-3.5" aria-hidden="true" /> : <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />}
                  <span>{isManual ? 'Delete' : draft.hidden ? 'Show again' : 'Hide from timetable'}</span>
                </button>
              )}
              {!isManual && draft.edited && (
                <button
                  type="button"
                  onClick={() => resetEntry(draft)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Use original day</span>
                </button>
              )}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-full border border-slate-300 bg-white px-4 py-1.5 text-xs font-bold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button type="submit" className="clay-pill-purple px-4 py-1.5 text-xs font-extrabold cursor-pointer">
                Save
              </button>
            </div>
          </div>
        </div>
      </motion.form>
    );
  };

  const renderEntry = (entry) => {
    const style = KIND_STYLE[entry.kind] || KIND_STYLE.class;
    const Icon = style.icon;
    const action = actionFor(entry);
    const done = !isInstructor && entry.kind === 'quiz' && completed.has(entry.itemId);
    const todo = isTodo(entry) && entry.date <= todayKey;
    const isNew = !isInstructor && entry.itemId && !completed.has(entry.itemId) && !seen[entry.itemId];
    const score = done ? results[entry.itemId]?.pct : null;
    const meta = [entry.detail, entry.paper || (entry.source === 'manual' ? 'Both papers' : '')].filter(Boolean).join(' · ');
    const isEditing = editing?.key === entry.key;
    const { number, topic } = entry.kind === 'quiz' ? splitQuizTitle(entry.title) : { number: '', topic: entry.title };

    return (
      <li key={entry.key}>
        <div
          className={`relative flex items-center gap-3 overflow-hidden rounded-2xl border bg-white py-4 pr-4 pl-5 sm:gap-5 sm:pl-6 ${
            entry.hidden ? 'border-dashed border-slate-300 opacity-60' : 'border-[#eadfce]'
          }`}
        >
          <span className={`absolute inset-y-0 left-0 w-1.5 ${style.bar}`} aria-hidden="true" />

          <div className="hidden w-16 shrink-0 text-xs font-semibold text-slate-500 sm:block">
            {entry.time ? formatTime(entry.time) : 'Any time'}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              {entry.time && (
                <span className="text-[11px] font-semibold text-slate-600 sm:hidden">{formatTime(entry.time)}</span>
              )}
              <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-extrabold ${style.chip}`}>
                <Icon className="h-3 w-3" aria-hidden="true" />
                {number || kindInfo(entry.kind).label}
              </span>
              {isNew && (
                <span className="rounded-full bg-rose-600 px-1.5 py-0.5 text-[10px] font-black text-white">New</span>
              )}
              {done && (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                  <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                  Done{score != null ? ` · ${score}%` : ''}
                </span>
              )}
              {todo && entry.date < todayKey && (
                <span className="text-[11px] font-bold text-rose-700">Not done yet</span>
              )}
              {isInstructor && entry.hidden && (
                <span className="text-[11px] font-bold text-slate-500">Hidden from students</span>
              )}
            </div>
            <p className="lms-item-title mt-2">{topic}</p>
            {meta && <p className="mt-1 text-xs text-slate-500">{meta}</p>}
            {entry.note && <p className="mt-1 text-xs italic text-slate-600">{entry.note}</p>}
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {action &&
              (action.href ? (
                <a
                  href={action.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-w-20 rounded-full bg-indigo-950 px-4 py-2 text-center text-xs font-extrabold text-white hover:bg-indigo-800"
                >
                  {action.label}
                </a>
              ) : (
                <button
                  type="button"
                  onClick={action.onClick}
                  className={`min-w-20 rounded-full px-4 py-2 text-xs font-extrabold cursor-pointer ${
                    todo ? 'bg-rose-600 text-white hover:bg-rose-700' : 'bg-indigo-950 text-white hover:bg-indigo-800'
                  }`}
                >
                  {action.label}
                </button>
              ))}
            {isInstructor && (
              <button
                type="button"
                onClick={() => (isEditing ? setEditing(null) : startEdit(entry))}
                aria-label={`Change ${entry.title}`}
                title="Change day, time or name"
                className="flex h-8 w-8 items-center justify-center rounded-full text-slate-500 hover:bg-violet-50 hover:text-violet-800 cursor-pointer"
              >
                <Pencil className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
        <AnimatePresence>{isEditing && renderForm()}</AnimatePresence>
      </li>
    );
  };

  const chip = (active) =>
    `shrink-0 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-extrabold transition cursor-pointer ${
      active ? 'bg-indigo-950 text-white' : 'bg-white text-indigo-950 border border-[#e5d9c8] hover:bg-violet-50'
    }`;

  return (
    <motion.section
      aria-labelledby="timetable-heading"
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="space-y-4 rounded-3xl border-2 border-[#e5d9c8] bg-[#fdf9f3] p-4 shadow-md sm:space-y-5 sm:p-7"
    >
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 id="timetable-heading" className="flex items-center gap-2 text-2xl font-black text-indigo-950">
            <CalendarDays className="h-6 w-6 text-violet-700" aria-hidden="true" />
            Timetable
          </h3>
          <p className="mt-1 text-sm text-slate-600">
            {isInstructor
              ? 'Everything you publish lands here on its own. Add classes, or tap the pencil to change a day.'
              : 'Your classes, quizzes and revision, day by day.'}
          </p>
        </div>
        {isInstructor && (
          <div className="flex flex-wrap items-center gap-2">
            {undo && (
              <button
                type="button"
                onClick={() => {
                  onUpdateTimetable(undo);
                  setUndo(null);
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Undo</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setEditing({ key: 'new', draft: newManual(todayKey) })}
              className="clay-pill-purple inline-flex items-center gap-1.5 px-4 py-2 text-xs font-extrabold cursor-pointer"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Add class</span>
            </button>
          </div>
        )}
      </header>

      <AnimatePresence>{isInstructor && editing?.key === 'new' && renderForm()}</AnimatePresence>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" aria-label="Which days" className="flex w-full rounded-full border border-[#e5d9c8] bg-white p-1 sm:inline-flex sm:w-auto">
          {[
            { id: 'upcoming', label: 'Today & coming up', count: upcoming.length },
            { id: 'past', label: 'Earlier', count: pastTodo },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={when === t.id}
              onClick={() => setWhen(t.id)}
              className={`flex-1 rounded-full px-4 py-1.5 text-xs font-extrabold whitespace-nowrap cursor-pointer sm:flex-none ${
                when === t.id ? 'bg-indigo-950 text-white' : 'text-indigo-950 hover:bg-violet-50'
              }`}
            >
              {t.label}
              {t.id === 'past' && t.count > 0 && (
                <span className="ml-1.5 rounded-full bg-rose-600 px-1.5 py-0.5 text-[10px] text-white">{t.count} to finish</span>
              )}
            </button>
          ))}
        </div>

      </div>

      <div className="-mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0" aria-label="Show">
        <select
          aria-label="Paper"
          value={paper}
          onChange={(e) => setPaper(e.target.value)}
          className="shrink-0 rounded-full border border-[#e5d9c8] bg-white px-3 py-1.5 text-xs font-bold text-indigo-950"
        >
          <option value="all">Both papers</option>
          <option value="Paper 1">Paper 1</option>
          <option value="Paper 2">Paper 2</option>
        </select>
        {FILTERS.map((f) => (
          <button key={f.id} type="button" aria-pressed={filter === f.id} onClick={() => setFilter(f.id)} className={chip(filter === f.id)}>
            {f.label}
          </button>
        ))}
      </div>

      {days.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-[#e5d9c8] bg-white/60 px-4 py-10 text-center text-sm text-slate-500">
          {when === 'upcoming'
            ? isInstructor
              ? 'Nothing planned from today on. Publish a quiz or flashcards, or add a class, and it will show here.'
              : 'Nothing planned from today on. Check Earlier for anything you missed.'
            : 'Nothing here yet.'}
        </div>
      ) : (
        <div className="space-y-6">
          {days.map(([key, list]) => {
            const h = dayHeading(key, todayKey);
            return (
              <section key={key} aria-label={h.label}>
                <h4 className="mb-2 flex items-baseline gap-2 text-sm text-indigo-950">
                  {h.lead && <span className="font-black">{h.lead}</span>}
                  <span className={h.lead ? 'font-semibold text-slate-500' : 'font-black'}>{h.label}</span>
                </h4>
                <ul className="space-y-3">{list.map(renderEntry)}</ul>
              </section>
            );
          })}
        </div>
      )}

      {isInstructor && hiddenCount > 0 && (
        <button
          type="button"
          onClick={() => setShowHidden((v) => !v)}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-indigo-950 cursor-pointer"
        >
          {showHidden ? <EyeOff className="h-3.5 w-3.5" aria-hidden="true" /> : <Eye className="h-3.5 w-3.5" aria-hidden="true" />}
          <span>{showHidden ? 'Hide' : 'Show'} {hiddenCount} hidden {hiddenCount === 1 ? 'entry' : 'entries'}</span>
        </button>
      )}

    </motion.section>
  );
}
