import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  BellRing,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Edit3,
  FileText,
  Layers,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import { PAPERS } from './syllabus';

const QUIZ_TYPES = [
  { id: '20', label: '20 Marks', tone: 'bg-rose-100 text-rose-900 border-rose-300' },
  { id: '50', label: '50 Marks', tone: 'bg-amber-100 text-amber-900 border-amber-300' },
  { id: '100', label: '100 Marks', tone: 'bg-indigo-100 text-indigo-900 border-indigo-300' },
  { id: '150', label: '150 Marks', tone: 'bg-violet-100 text-violet-900 border-violet-300' },
  { id: 'pretest', label: 'Pre-Test', tone: 'bg-fuchsia-100 text-fuchsia-900 border-fuchsia-300' },
  { id: 'revision', label: 'Revision Test', tone: 'bg-emerald-100 text-emerald-900 border-emerald-300' },
];

function quizTypeLabel(val) {
  return QUIZ_TYPES.find((t) => t.id === String(val || '20'))?.label || `${val || '20'} Marks`;
}

function createEmptyRow(defaultPaper = 'Paper 2') {
  return {
    id: `tt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    date: new Date().toISOString().slice(0, 10),
    paper: defaultPaper,
    subject: '',
    quiz1Id: '',
    quiz1Label: '',
    quiz2Id: '',
    quiz2Label: '',
    resourceId: '',
    resourceLabel: '',
    flashcardId: '',
    weeklyMarks: '20',
    updatedAt: new Date().toISOString(),
  };
}

/** Merge duplicate rows that share the same date so each date has one clean consolidated row. */
function consolidateByDate(list = []) {
  const byDate = new Map();
  for (const r of list) {
    const key = r.date || 'unscheduled';
    if (!byDate.has(key)) {
      byDate.set(key, { ...r });
    } else {
      const existing = byDate.get(key);
      if (!existing.subject && r.subject) existing.subject = r.subject;
      else if (r.subject && !existing.subject.includes(r.subject)) {
        existing.subject = `${existing.subject} • ${r.subject}`;
      }
      if (!existing.quiz1Id && r.quiz1Id) existing.quiz1Id = r.quiz1Id;
      else if (!existing.quiz2Id && r.quiz1Id && r.quiz1Id !== existing.quiz1Id) existing.quiz2Id = r.quiz1Id;
      if (!existing.quiz2Id && r.quiz2Id && r.quiz2Id !== existing.quiz1Id) existing.quiz2Id = r.quiz2Id;
      if (!existing.resourceId && r.resourceId) existing.resourceId = r.resourceId;
      if (!existing.flashcardId && r.flashcardId) existing.flashcardId = r.flashcardId;
      if (r.updatedAt && (!existing.updatedAt || r.updatedAt > existing.updatedAt)) {
        existing.updatedAt = r.updatedAt;
      }
    }
  }
  return Array.from(byDate.values()).sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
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
  onNavigateWeeklyTier,
}) {
  const [editingRow, setEditingRow] = useState(null);
  const [paperFilter, setPaperFilter] = useState('all'); // 'all' | 'Paper 1' | 'Paper 2'
  const [activeTier, setActiveTier] = useState('all');
  const [previousSnapshot, setPreviousSnapshot] = useState(null);

  const quizzes = useMemo(() => contents.filter((c) => c.type === 'quiz'), [contents]);
  const materialsAndVideos = useMemo(
    () => contents.filter((c) => c.type === 'material' || c.type === 'ppt' || c.type === 'video'),
    [contents]
  );

  const paper1Quizzes = useMemo(() => quizzes.filter((q) => q.paper === 'Paper 1'), [quizzes]);
  const paper2Quizzes = useMemo(() => quizzes.filter((q) => q.paper !== 'Paper 1'), [quizzes]);
  const paper1Materials = useMemo(() => materialsAndVideos.filter((m) => m.paper === 'Paper 1'), [materialsAndVideos]);
  const paper2Materials = useMemo(() => materialsAndVideos.filter((m) => m.paper !== 'Paper 1'), [materialsAndVideos]);
  const paper1Flashcards = useMemo(() => flashcards.filter((f) => f.paper === 'Paper 1'), [flashcards]);
  const paper2Flashcards = useMemo(() => flashcards.filter((f) => f.paper !== 'Paper 1'), [flashcards]);

  const paper1Subjects = useMemo(() => {
    const p1 = PAPERS.find((p) => p.id === 'Paper 1');
    const out = [];
    for (const u of p1?.units || []) {
      out.push(`Paper 1 • ${u.numeral ? `Unit ${u.numeral}: ` : ''}${u.name}`);
      for (const sub of u.subtopics || []) {
        out.push(`Paper 1 • ${u.name} — ${sub}`);
      }
    }
    return out;
  }, []);

  const paper2Subjects = useMemo(() => {
    const p2 = PAPERS.find((p) => p.id === 'Paper 2');
    const out = [];
    for (const u of p2?.units || []) {
      out.push(`Paper 2 • ${u.numeral ? `Unit ${u.numeral}: ` : ''}${u.name}`);
      for (const sub of u.subtopics || []) {
        out.push(`Paper 2 • ${u.name} — ${sub}`);
      }
    }
    return out;
  }, []);

  const completedSet = useMemo(() => new Set(currentStudent?.completedIds || []), [currentStudent?.completedIds]);
  const seenMap = useMemo(() => currentStudent?.timetableSeenAt || {}, [currentStudent?.timetableSeenAt]);
  const quizResults = currentStudent?.quizResults || {};

  // Consolidate rows by date so one date holds all activities without repetitions
  const rows = useMemo(() => consolidateByDate(Array.isArray(timetable) ? timetable : []), [timetable]);

  const filteredRows = useMemo(() => {
    return rows.filter((r) => {
      const rowPaper = r.paper || (/paper\s*1/i.test(r.subject || '') ? 'Paper 1' : 'Paper 2');
      if (paperFilter !== 'all' && rowPaper !== paperFilter) return false;
      if (activeTier !== 'all' && String(r.weeklyMarks || '20') !== activeTier) return false;
      return true;
    });
  }, [rows, paperFilter, activeTier]);

  const commitTimetable = (nextRows, saveUndo = false) => {
    if (saveUndo) setPreviousSnapshot(timetable);
    onUpdateTimetable(consolidateByDate(nextRows));
  };

  const handleRetrieve = () => {
    if (!previousSnapshot) return;
    onUpdateTimetable(previousSnapshot);
    setPreviousSnapshot(null);
  };

  const handleSaveRow = (e) => {
    e.preventDefault();
    if (!editingRow) return;
    const nextRow = { ...editingRow, updatedAt: new Date().toISOString() };
    const exists = rows.some((r) => r.id === nextRow.id);
    const next = exists ? rows.map((r) => (r.id === nextRow.id ? nextRow : r)) : [nextRow, ...rows];
    commitTimetable(next, true);
    setEditingRow(null);
  };

  const handleDeleteRow = (rowId) => {
    commitTimetable(rows.filter((r) => r.id !== rowId), true);
  };

  const updateRowInline = (rowId, patch) => {
    commitTimetable(
      rows.map((r) => (r.id === rowId ? { ...r, ...patch, updatedAt: new Date().toISOString() } : r)),
      false
    );
  };

  const handleAutoAddAll = (kind) => {
    const today = new Date().toISOString().slice(0, 10);
    const draft = rows.map((r) => ({ ...r }));
    const findOrCreateDateRow = (dateKey, paper, subjectTitle, quizType = '20') => {
      let row = draft.find((r) => r.date === dateKey);
      if (!row) {
        row = {
          id: `tt-${dateKey}-${Math.random().toString(36).slice(2, 5)}`,
          date: dateKey,
          paper,
          subject: subjectTitle,
          quiz1Id: '',
          quiz1Label: '',
          quiz2Id: '',
          quiz2Label: '',
          resourceId: '',
          resourceLabel: '',
          flashcardId: '',
          weeklyMarks: quizType,
          updatedAt: new Date().toISOString(),
        };
        draft.unshift(row);
      }
      return row;
    };

    let added = 0;
    if (kind === 'quizzes') {
      const used = new Set();
      draft.forEach((r) => {
        if (r.quiz1Id) used.add(r.quiz1Id);
        if (r.quiz2Id) used.add(r.quiz2Id);
      });
      quizzes.filter((q) => !used.has(q.id)).forEach((q) => {
        const dateKey = (q.publishedOn || '').slice(0, 10) || today;
        const qType = q.isPreTest ? 'pretest' : String(q.quizMarks || (q.daily ? '20' : '50'));
        const row = findOrCreateDateRow(dateKey, q.paper || 'Paper 2', `${q.paper || 'Paper 2'} • ${q.subject || q.title}`, qType);
        if (!row.quiz1Id) row.quiz1Id = q.id;
        else if (!row.quiz2Id) row.quiz2Id = q.id;
        row.updatedAt = new Date().toISOString();
        added += 1;
      });
    } else if (kind === 'flashcards') {
      const used = new Set(draft.map((r) => r.flashcardId).filter(Boolean));
      flashcards.filter((f) => f.published !== false && !used.has(f.id)).forEach((f) => {
        const row = findOrCreateDateRow(today, f.paper || 'Paper 2', `${f.paper || 'Paper 2'} • ${f.subject || f.keyword || 'Flashcard'}`, 'revision');
        if (!row.flashcardId) {
          row.flashcardId = f.id;
          row.updatedAt = new Date().toISOString();
          added += 1;
        }
      });
    } else if (kind === 'materials') {
      const used = new Set(draft.map((r) => r.resourceId).filter(Boolean));
      materialsAndVideos.filter((m) => !used.has(m.id)).forEach((m) => {
        const row = findOrCreateDateRow(today, m.paper || 'Paper 2', `${m.paper || 'Paper 2'} • ${m.subject || m.title}`, 'revision');
        if (!row.resourceId) {
          row.resourceId = m.id;
          row.updatedAt = new Date().toISOString();
          added += 1;
        }
      });
    }

    if (!added) return;
    commitTimetable(draft, true);
  };

  const resolveItem = (itemId) => contents.find((c) => c.id === itemId) || null;
  const resolveFlashcard = (fcId) => flashcards.find((f) => f.id === fcId) || null;

  const isRowBlinking = (row) => {
    if (isInstructor) return false;
    const itemsToCheck = [row.quiz1Id, row.quiz2Id, row.resourceId].filter(Boolean);
    if (!itemsToCheck.length) return false;
    return itemsToCheck.some((id) => {
      if (completedSet.has(id)) return false;
      const seenAt = seenMap[id];
      if (!seenAt) return true;
      return row.updatedAt && new Date(row.updatedAt).getTime() > new Date(seenAt).getTime();
    });
  };

  const handleStudentClickItem = (item) => {
    if (!item) return;
    if (!isInstructor && onMarkTimetableSeen) onMarkTimetableSeen(item.id);
    onOpenContent(item);
  };

  const renderQuizCell = (row, quizId, fallbackLabel, slotName) => {
    const item = quizId ? resolveItem(quizId) : null;
    if (!item && !fallbackLabel) return <span className="text-xs text-slate-400">—</span>;

    const done = item ? completedSet.has(item.id) : false;
    const score = item ? quizResults[item.id]?.pct : null;
    const isIncomplete = !isInstructor && item && !done;
    const blinking =
      !isInstructor &&
      item &&
      !done &&
      (!seenMap[item.id] || (row.updatedAt && new Date(row.updatedAt).getTime() > new Date(seenMap[item.id]).getTime()));

    return (
      <div className="space-y-1">
        {item ? (
          <button
            type="button"
            onClick={() => handleStudentClickItem(item)}
            className={`inline-flex w-full items-center justify-between gap-1.5 rounded-xl border px-3 py-2 text-left text-xs font-extrabold transition cursor-pointer ${
              done
                ? 'border-emerald-300 bg-emerald-100/80 text-emerald-950 hover:bg-emerald-100'
                : isIncomplete
                  ? `border-rose-400 bg-rose-100 text-rose-900 hover:bg-rose-200 ${blinking ? 'animate-pulse ring-2 ring-rose-500/70' : ''}`
                  : 'border-sky-200 bg-sky-100/70 text-indigo-950 hover:bg-sky-100'
            }`}
          >
            <span className="flex min-w-0 items-center gap-1.5">
              <ClipboardCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{item.title}</span>
            </span>
            {blinking && (
              <span className="shrink-0 rounded-full bg-rose-600 px-1.5 py-0.5 text-[9px] font-black uppercase text-white">
                New
              </span>
            )}
          </button>
        ) : (
          <span className="inline-block rounded-lg bg-white/80 px-2.5 py-1 text-xs font-bold text-slate-700">
            {fallbackLabel}
          </span>
        )}

        {!isInstructor && item && (
          <p className={`flex items-center gap-1 text-[10px] font-extrabold ${done ? 'text-emerald-700' : 'text-rose-700'}`}>
            {done ? (
              <>
                <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                <span>Completed{score != null ? ` (${score}%)` : ''}</span>
              </>
            ) : (
              <>
                <AlertCircle className="h-3 w-3" aria-hidden="true" />
                <span>Incomplete — {slotName} pending</span>
              </>
            )}
          </p>
        )}
      </div>
    );
  };

  const renderQuizSelect = (value, onChange, ariaLabel) => (
    <select
      aria-label={ariaLabel}
      value={value || ''}
      onChange={(e) => onChange(e.target.value)}
      className="clay-input min-h-9! w-full! rounded-xl! py-1! text-xs!"
    >
      <option value="">— Select Paper 1 / Paper 2 Quiz —</option>
      {paper1Quizzes.length > 0 && (
        <optgroup label="Paper 1 Quizzes">
          {paper1Quizzes.map((q) => (
            <option key={q.id} value={q.id}>{q.title}</option>
          ))}
        </optgroup>
      )}
      {paper2Quizzes.length > 0 && (
        <optgroup label="Paper 2 Quizzes">
          {paper2Quizzes.map((q) => (
            <option key={q.id} value={q.id}>{q.title}</option>
          ))}
        </optgroup>
      )}
    </select>
  );

  const renderMaterialSelect = (value, onChange, ariaLabel) => (
    <select
      aria-label={ariaLabel}
      value={value || ''}
      onChange={(e) => onChange(e.target.value)}
      className="clay-input min-h-9! w-full! rounded-xl! py-1! text-xs!"
    >
      <option value="">— Select Material / Video —</option>
      {paper1Materials.length > 0 && (
        <optgroup label="Paper 1 Materials & Videos">
          {paper1Materials.map((m) => (
            <option key={m.id} value={m.id}>[{m.type.toUpperCase()}] {m.title}</option>
          ))}
        </optgroup>
      )}
      {paper2Materials.length > 0 && (
        <optgroup label="Paper 2 Materials & Videos">
          {paper2Materials.map((m) => (
            <option key={m.id} value={m.id}>[{m.type.toUpperCase()}] {m.title}</option>
          ))}
        </optgroup>
      )}
    </select>
  );

  const renderFlashcardSelect = (value, onChange, ariaLabel) => (
    <select
      aria-label={ariaLabel}
      value={value || ''}
      onChange={(e) => onChange(e.target.value)}
      className="clay-input min-h-9! w-full! rounded-xl! py-1! text-xs!"
    >
      <option value="">— Select Flashcard —</option>
      {paper1Flashcards.length > 0 && (
        <optgroup label="Paper 1 Flashcards">
          {paper1Flashcards.map((f) => (
            <option key={f.id} value={f.id}>{f.keyword || f.subject || 'Untitled Card'}</option>
          ))}
        </optgroup>
      )}
      {paper2Flashcards.length > 0 && (
        <optgroup label="Paper 2 Flashcards">
          {paper2Flashcards.map((f) => (
            <option key={f.id} value={f.id}>{f.keyword || f.subject || 'Untitled Card'}</option>
          ))}
        </optgroup>
      )}
    </select>
  );

  const formPaper = editingRow?.paper || 'Paper 2';

  return (
    <motion.section
      aria-labelledby="timetable-heading"
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="rounded-3xl border-2 border-[#e5d9c8] bg-[#fdf9f3] p-5 shadow-md sm:p-7 space-y-5"
    >
      {/* QUIZ SCHEDULE Header (matching reference video style) */}
      <div className="flex flex-col items-center text-center space-y-1">
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 320, damping: 18 }}
          className="inline-flex items-center gap-2"
        >
          <Calendar className="h-6 w-6 text-violet-700" aria-hidden="true" />
          <h3 id="timetable-heading" className="text-2xl font-black uppercase tracking-[0.14em] text-indigo-950 sm:text-3xl">
            Quiz Schedule
          </h3>
        </motion.div>
        <p className="text-xs font-medium text-slate-600">
          {isInstructor
            ? 'All activities for each date stay grouped cleanly on one row. Use Retrieve anytime to undo changes.'
            : 'All quizzes, materials, and flashcards for each date in one place. Blinking items are new; red items are incomplete.'}
        </p>
      </div>

      {/* Admin Controls */}
      {isInstructor && (
        <div className="flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => handleAutoAddAll('quizzes')}
            className="inline-flex items-center gap-1.5 rounded-full border border-violet-300 bg-violet-100/80 px-3.5 py-2 text-xs font-extrabold text-indigo-950 hover:bg-violet-200/70 cursor-pointer"
          >
            <Sparkles className="h-3.5 w-3.5 text-violet-700" aria-hidden="true" />
            <span>Auto-Add Quizzes</span>
          </button>
          <button
            type="button"
            onClick={() => handleAutoAddAll('flashcards')}
            className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-100/80 px-3.5 py-2 text-xs font-extrabold text-amber-950 hover:bg-amber-200/70 cursor-pointer"
          >
            <Layers className="h-3.5 w-3.5 text-amber-700" aria-hidden="true" />
            <span>Auto-Add Flashcards</span>
          </button>
          <button
            type="button"
            onClick={() => handleAutoAddAll('materials')}
            className="inline-flex items-center gap-1.5 rounded-full border border-sky-300 bg-sky-100/80 px-3.5 py-2 text-xs font-extrabold text-sky-950 hover:bg-sky-200/70 cursor-pointer"
          >
            <FileText className="h-3.5 w-3.5 text-sky-700" aria-hidden="true" />
            <span>Auto-Add Materials</span>
          </button>
          {previousSnapshot && (
            <button
              type="button"
              onClick={handleRetrieve}
              className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400 bg-emerald-100 px-4 py-2 text-xs font-extrabold text-emerald-950 hover:bg-emerald-200 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Retrieve Previous</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setEditingRow(createEmptyRow(paperFilter === 'Paper 1' ? 'Paper 1' : 'Paper 2'))}
            className="clay-pill-purple inline-flex items-center gap-1.5 px-4 py-2 text-xs font-extrabold cursor-pointer"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Schedule Entry</span>
          </button>
        </div>
      )}

      {/* Paper 1 / Paper 2 Switcher + Quiz Type Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" aria-label="Filter timetable by Paper" className="inline-flex rounded-full border border-violet-200 bg-white p-1">
          {[
            { id: 'all', label: 'All Papers' },
            { id: 'Paper 1', label: 'Paper 1' },
            { id: 'Paper 2', label: 'Paper 2' },
          ].map((p) => (
            <button
              key={p.id}
              type="button"
              role="tab"
              aria-selected={paperFilter === p.id}
              onClick={() => setPaperFilter(p.id)}
              className={`rounded-full px-3.5 py-1 text-xs font-extrabold cursor-pointer ${
                paperFilter === p.id ? 'bg-indigo-950 text-white' : 'text-indigo-950 hover:bg-violet-50'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        {onNavigateWeeklyTier && (
          <button
            type="button"
            onClick={() => onNavigateWeeklyTier(activeTier === 'all' ? '20' : activeTier)}
            className="text-xs font-extrabold text-violet-700 hover:underline cursor-pointer"
          >
            Open in Quizzes Section →
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setActiveTier('all')}
          className={`rounded-full border px-3.5 py-1.5 text-xs font-extrabold transition cursor-pointer ${
            activeTier === 'all'
              ? 'border-indigo-950 bg-indigo-950 text-white'
              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
          }`}
        >
          All Types ({rows.length})
        </button>
        {QUIZ_TYPES.map((tier) => {
          const count = rows.filter((r) => String(r.weeklyMarks || '20') === tier.id).length;
          const active = activeTier === tier.id;
          return (
            <button
              key={tier.id}
              type="button"
              onClick={() => setActiveTier(tier.id)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-extrabold transition cursor-pointer ${
                active ? 'border-indigo-950 bg-indigo-950 text-white' : tier.tone
              }`}
            >
              {tier.label} ({count})
            </button>
          );
        })}
      </div>

      {/* Admin Add / Edit Form */}
      {isInstructor && editingRow && (
        <form
          onSubmit={handleSaveRow}
          className="rounded-2xl border-2 border-violet-300 bg-white p-4 shadow-sm space-y-3"
        >
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-extrabold text-indigo-950">
              {rows.some((r) => r.id === editingRow.id) ? 'Edit Schedule Entry' : 'New Schedule Entry'}
            </h4>
            <button
              type="button"
              onClick={() => setEditingRow(null)}
              className="rounded-full p-1 text-slate-500 hover:bg-slate-100 cursor-pointer"
              aria-label="Cancel timetable edit"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase text-slate-600">Date *</label>
              <input
                type="date"
                required
                value={editingRow.date}
                onChange={(e) => setEditingRow((r) => ({ ...r, date: e.target.value }))}
                className="clay-input min-h-10! py-1.5! text-xs!"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase text-slate-600">Select Paper *</label>
              <select
                value={formPaper}
                onChange={(e) => setEditingRow((r) => ({ ...r, paper: e.target.value }))}
                className="clay-input min-h-10! py-1.5! text-xs!"
              >
                <option value="Paper 1">Paper 1</option>
                <option value="Paper 2">Paper 2</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase text-slate-600">Quiz Type</label>
              <select
                value={editingRow.weeklyMarks || '20'}
                onChange={(e) => setEditingRow((r) => ({ ...r, weeklyMarks: e.target.value }))}
                className="clay-input min-h-10! py-1.5! text-xs!"
              >
                {QUIZ_TYPES.map((qt) => (
                  <option key={qt.id} value={qt.id}>{qt.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase text-slate-600">Paper 1 Subject</label>
              <select
                value={paper1Subjects.includes(editingRow.subject) ? editingRow.subject : ''}
                onChange={(e) => {
                  if (e.target.value) setEditingRow((r) => ({ ...r, paper: 'Paper 1', subject: e.target.value }));
                }}
                className="clay-input min-h-10! py-1.5! text-xs!"
              >
                <option value="">— Pick Paper 1 Subject —</option>
                {paper1Subjects.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase text-slate-600">Paper 2 Subject</label>
              <select
                value={paper2Subjects.includes(editingRow.subject) ? editingRow.subject : ''}
                onChange={(e) => {
                  if (e.target.value) setEditingRow((r) => ({ ...r, paper: 'Paper 2', subject: e.target.value }));
                }}
                className="clay-input min-h-10! py-1.5! text-xs!"
              >
                <option value="">— Pick Paper 2 Subject —</option>
                {paper2Subjects.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase text-slate-600">Subject Title *</label>
              <input
                type="text"
                required
                value={editingRow.subject}
                onChange={(e) => setEditingRow((r) => ({ ...r, subject: e.target.value }))}
                placeholder="Selected subject or custom title..."
                className="clay-input min-h-10! py-1.5! text-xs!"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase text-slate-600">Quiz 1 (Day)</label>
              {renderQuizSelect(
                editingRow.quiz1Id,
                (val) => setEditingRow((r) => ({ ...r, quiz1Id: val })),
                'Quiz 1 (Day)'
              )}
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase text-slate-600">Quiz 2 (Evening)</label>
              {renderQuizSelect(
                editingRow.quiz2Id,
                (val) => setEditingRow((r) => ({ ...r, quiz2Id: val })),
                'Quiz 2 (Evening)'
              )}
            </div>

            <div className="space-y-2">
              <div>
                <label className="mb-1 block text-[11px] font-bold uppercase text-slate-600">Material / Video</label>
                {renderMaterialSelect(
                  editingRow.resourceId,
                  (val) => setEditingRow((r) => ({ ...r, resourceId: val })),
                  'Material / Video'
                )}
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold uppercase text-slate-600">Flashcard</label>
                {renderFlashcardSelect(
                  editingRow.flashcardId,
                  (val) => setEditingRow((r) => ({ ...r, flashcardId: val })),
                  'Flashcard'
                )}
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditingRow(null)}
              className="rounded-full border border-slate-300 bg-white px-4 py-1.5 text-xs font-bold text-slate-700 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="clay-pill-purple inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-extrabold cursor-pointer"
            >
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Save Entry</span>
            </button>
          </div>
        </form>
      )}

      {/* Pastel Quiz Schedule Grid (1 row per Date, all activities consolidated) */}
      <div className="overflow-x-auto rounded-2xl border-2 border-[#cbbba7] bg-white shadow-xs">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b-2 border-[#cbbba7] bg-[#f4ede3] font-mono text-[11px] font-extrabold uppercase tracking-wider text-indigo-950">
              <th className="px-3.5 py-3">Date</th>
              <th className="px-3.5 py-3">Subject</th>
              <th className="px-3.5 py-3">Quiz 1 (Day)</th>
              <th className="px-3.5 py-3">Quiz 2 (Evening)</th>
              <th className="px-3.5 py-3">Material &amp; Flashcard</th>
              {isInstructor && <th className="px-3.5 py-3 text-right">Actions</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#e6dacb]">
            {filteredRows.length === 0 ? (
              <tr>
                <td colSpan={isInstructor ? 6 : 5} className="px-4 py-8 text-center text-sm text-slate-500">
                  {isInstructor
                    ? 'No schedule entries yet. Use Auto-Add Quizzes / Flashcards / Materials or Schedule Entry above.'
                    : 'Your professor has not published a quiz schedule for this section yet.'}
                </td>
              </tr>
            ) : (
              filteredRows.map((row, idx) => {
                const blinking = isRowBlinking(row);
                const resItem = row.resourceId ? resolveItem(row.resourceId) : null;
                const fcItem = row.flashcardId ? resolveFlashcard(row.flashcardId) : null;
                const resDone = resItem ? completedSet.has(resItem.id) : false;
                const resBlinking =
                  !isInstructor &&
                  resItem &&
                  !resDone &&
                  (!seenMap[resItem.id] ||
                    (row.updatedAt && new Date(row.updatedAt).getTime() > new Date(seenMap[resItem.id]).getTime()));

                return (
                  <motion.tr
                    key={row.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25, delay: idx * 0.04 }}
                    className={blinking ? 'bg-amber-50/70' : 'hover:bg-[#faf6ef]'}
                  >
                    <td className="whitespace-nowrap bg-[#f7eefc]/60 px-3.5 py-3 align-top font-mono font-bold text-indigo-950">
                      {isInstructor ? (
                        <input
                          type="date"
                          aria-label={`Change date for ${row.subject}`}
                          value={row.date || ''}
                          onChange={(e) => updateRowInline(row.id, { date: e.target.value })}
                          className="clay-input min-h-9! w-36! rounded-xl! px-2! py-1! text-xs!"
                        />
                      ) : (
                        <div className="flex items-center gap-1.5">
                          {blinking && (
                            <BellRing className="h-4 w-4 animate-bounce text-rose-600" aria-label="New upload" />
                          )}
                          <span>{row.date}</span>
                        </div>
                      )}
                      <span className="mt-1.5 inline-block rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-extrabold text-violet-800">
                        {quizTypeLabel(row.weeklyMarks)}
                      </span>
                    </td>

                    <td className="bg-[#fef8e6]/60 px-3.5 py-3 align-top font-extrabold text-indigo-950">
                      {row.subject}
                    </td>

                    <td className="bg-[#edf7fd]/60 px-3.5 py-3 align-top min-w-[175px]">
                      {isInstructor
                        ? renderQuizSelect(
                            row.quiz1Id,
                            (val) => updateRowInline(row.id, { quiz1Id: val }),
                            `Quiz 1 (Day) for ${row.subject}`
                          )
                        : renderQuizCell(row, row.quiz1Id, row.quiz1Label, 'Quiz 1 (Day)')}
                    </td>

                    <td className="bg-[#fdf0ec]/60 px-3.5 py-3 align-top min-w-[175px]">
                      {isInstructor
                        ? renderQuizSelect(
                            row.quiz2Id,
                            (val) => updateRowInline(row.id, { quiz2Id: val }),
                            `Quiz 2 (Evening) for ${row.subject}`
                          )
                        : renderQuizCell(row, row.quiz2Id, row.quiz2Label, 'Quiz 2 (Evening)')}
                    </td>

                    <td className="bg-[#eefaf3]/60 px-3.5 py-3 align-top space-y-1.5 min-w-[185px]">
                      {isInstructor ? (
                        <div className="space-y-1.5">
                          {renderMaterialSelect(
                            row.resourceId,
                            (val) => updateRowInline(row.id, { resourceId: val }),
                            `Material for ${row.subject}`
                          )}
                          {renderFlashcardSelect(
                            row.flashcardId,
                            (val) => updateRowInline(row.id, { flashcardId: val }),
                            `Flashcard for ${row.subject}`
                          )}
                        </div>
                      ) : (
                        <>
                          {resItem && (
                            <button
                              type="button"
                              onClick={() => handleStudentClickItem(resItem)}
                              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-extrabold cursor-pointer ${
                                resDone
                                  ? 'border-emerald-300 bg-emerald-100 text-emerald-950'
                                  : resBlinking
                                    ? 'animate-pulse border-amber-400 bg-amber-100 text-amber-950 ring-2 ring-amber-400'
                                    : 'border-sky-200 bg-white text-sky-900 hover:bg-sky-50'
                              }`}
                            >
                              {resItem.type === 'video' ? (
                                <Video className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                              ) : (
                                <FileText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                              )}
                              <span className="max-w-[150px] truncate">{resItem.title}</span>
                              {resBlinking && (
                                <span className="rounded-full bg-amber-600 px-1.5 py-0.5 text-[9px] font-black text-white">
                                  New
                                </span>
                              )}
                            </button>
                          )}
                          {fcItem && onOpenFlashcard && (
                            <button
                              type="button"
                              onClick={() => onOpenFlashcard(fcItem)}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-violet-200 bg-white px-3 py-1.5 text-xs font-extrabold text-indigo-950 hover:bg-violet-50 cursor-pointer"
                            >
                              <Layers className="h-3.5 w-3.5 shrink-0 text-violet-700" aria-hidden="true" />
                              <span className="max-w-[150px] truncate">{fcItem.keyword || 'Flashcard'}</span>
                            </button>
                          )}
                          {!resItem && !fcItem && (
                            <span className="text-slate-400">{row.resourceLabel || '—'}</span>
                          )}
                        </>
                      )}
                    </td>

                    {isInstructor && (
                      <td className="whitespace-nowrap px-3.5 py-3 align-top text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setEditingRow({ ...row })}
                            aria-label={`Edit ${row.subject}`}
                            className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-100 text-amber-900 hover:bg-amber-200 cursor-pointer"
                          >
                            <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteRow(row.id)}
                            aria-label={`Delete ${row.subject}`}
                            className="flex h-8 w-8 items-center justify-center rounded-full bg-rose-100 text-rose-700 hover:bg-rose-200 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    )}
                  </motion.tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </motion.section>
  );
}
