import { useMemo, useState } from 'react';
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

  const quizzes = useMemo(() => contents.filter((c) => c.type === 'quiz'), [contents]);
  const materialsAndVideos = useMemo(
    () => contents.filter((c) => c.type === 'material' || c.type === 'ppt' || c.type === 'video'),
    [contents]
  );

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

  const rows = useMemo(() => {
    const list = Array.isArray(timetable) ? [...timetable] : [];
    return list.sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
  }, [timetable]);

  const filteredRows = useMemo(() => {
    return rows.filter((r) => {
      const rowPaper = r.paper || (/paper\s*1/i.test(r.subject || '') ? 'Paper 1' : 'Paper 2');
      if (paperFilter !== 'all' && rowPaper !== paperFilter) return false;
      if (activeTier !== 'all' && String(r.weeklyMarks || '20') !== activeTier) return false;
      return true;
    });
  }, [rows, paperFilter, activeTier]);

  const handleSaveRow = (e) => {
    e.preventDefault();
    if (!editingRow) return;
    const nextRow = {
      ...editingRow,
      updatedAt: new Date().toISOString(),
    };
    const exists = rows.some((r) => r.id === nextRow.id);
    const next = exists ? rows.map((r) => (r.id === nextRow.id ? nextRow : r)) : [nextRow, ...rows];
    onUpdateTimetable(next);
    setEditingRow(null);
  };

  const handleAutoAddQuizzes = () => {
    const scheduledIds = new Set();
    rows.forEach((r) => {
      if (r.quiz1Id) scheduledIds.add(r.quiz1Id);
      if (r.quiz2Id) scheduledIds.add(r.quiz2Id);
    });
    const unscheduled = quizzes.filter((q) => !scheduledIds.has(q.id));
    if (!unscheduled.length) {
      window.alert('All published quizzes are already on the Timetable!');
      return;
    }
    const today = new Date().toISOString().slice(0, 10);
    const newRows = unscheduled.map((q, idx) => {
      const qType = q.isPreTest
        ? 'pretest'
        : String(q.quizMarks || (q.daily ? '20' : '50'));
      return {
        id: `tt-auto-${q.id}-${idx}`,
        date: (q.publishedOn || '').slice(0, 10) || today,
        paper: q.paper === 'Paper 1' ? 'Paper 1' : 'Paper 2',
        subject: `${q.paper || 'Paper 2'} • ${q.subject || q.title}`,
        quiz1Id: q.id,
        quiz1Label: '',
        quiz2Id: '',
        quiz2Label: '',
        resourceId: '',
        resourceLabel: '',
        flashcardId: '',
        weeklyMarks: QUIZ_TYPES.some((t) => t.id === qType) ? qType : '20',
        updatedAt: new Date().toISOString(),
      };
    });
    onUpdateTimetable([...newRows, ...rows]);
  };

  const handleAutoAddFlashcards = () => {
    const scheduledFcIds = new Set(rows.map((r) => r.flashcardId).filter(Boolean));
    const unscheduled = flashcards.filter((f) => f.published !== false && !scheduledFcIds.has(f.id));
    if (!unscheduled.length) {
      window.alert('All published flashcards are already on the Timetable!');
      return;
    }
    const today = new Date().toISOString().slice(0, 10);
    const newRows = unscheduled.map((f, idx) => ({
      id: `tt-fc-${f.id}-${idx}`,
      date: today,
      paper: f.paper === 'Paper 1' ? 'Paper 1' : 'Paper 2',
      subject: `${f.paper || 'Paper 2'} • ${f.subject || f.keyword || 'Flashcard'}`,
      quiz1Id: '',
      quiz1Label: '',
      quiz2Id: '',
      quiz2Label: '',
      resourceId: '',
      resourceLabel: '',
      flashcardId: f.id,
      weeklyMarks: 'revision',
      updatedAt: new Date().toISOString(),
    }));
    onUpdateTimetable([...newRows, ...rows]);
  };

  const handleAutoAddMaterials = () => {
    const scheduledResIds = new Set(rows.map((r) => r.resourceId).filter(Boolean));
    const unscheduled = materialsAndVideos.filter((m) => !scheduledResIds.has(m.id));
    if (!unscheduled.length) {
      window.alert('All published materials & videos are already on the Timetable!');
      return;
    }
    const today = new Date().toISOString().slice(0, 10);
    const newRows = unscheduled.map((m, idx) => ({
      id: `tt-mat-${m.id}-${idx}`,
      date: today,
      paper: m.paper === 'Paper 1' ? 'Paper 1' : 'Paper 2',
      subject: `${m.paper || 'Paper 2'} • ${m.subject || m.title}`,
      quiz1Id: '',
      quiz1Label: '',
      quiz2Id: '',
      quiz2Label: '',
      resourceId: m.id,
      resourceLabel: '',
      flashcardId: '',
      weeklyMarks: 'revision',
      updatedAt: new Date().toISOString(),
    }));
    onUpdateTimetable([...newRows, ...rows]);
  };

  const handleDeleteRow = (rowId) => {
    if (!window.confirm('Remove this timetable entry?')) return;
    onUpdateTimetable(rows.filter((r) => r.id !== rowId));
  };

  const updateRowInline = (rowId, patch) => {
    onUpdateTimetable(
      rows.map((r) =>
        r.id === rowId ? { ...r, ...patch, updatedAt: new Date().toISOString() } : r
      )
    );
  };

  const paper1Quizzes = useMemo(() => quizzes.filter((q) => q.paper === 'Paper 1'), [quizzes]);
  const paper2Quizzes = useMemo(() => quizzes.filter((q) => q.paper !== 'Paper 1'), [quizzes]);
  const paper1Materials = useMemo(() => materialsAndVideos.filter((m) => m.paper === 'Paper 1'), [materialsAndVideos]);
  const paper2Materials = useMemo(() => materialsAndVideos.filter((m) => m.paper !== 'Paper 1'), [materialsAndVideos]);
  const paper1Flashcards = useMemo(() => flashcards.filter((f) => f.paper === 'Paper 1'), [flashcards]);
  const paper2Flashcards = useMemo(() => flashcards.filter((f) => f.paper !== 'Paper 1'), [flashcards]);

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
    if (!isInstructor && onMarkTimetableSeen) {
      onMarkTimetableSeen(item.id);
    }
    onOpenContent(item);
  };

  const renderQuizCell = (row, quizId, fallbackLabel, slotName) => {
    const item = quizId ? resolveItem(quizId) : null;
    if (!item && !fallbackLabel) {
      return <span className="text-xs text-slate-400">—</span>;
    }

    const done = item ? completedSet.has(item.id) : false;
    const score = item ? quizResults[item.id]?.pct : null;
    const isIncomplete = !isInstructor && item && !done;
    const blinking =
      !isInstructor &&
      item &&
      !done &&
      (!seenMap[item.id] ||
        (row.updatedAt && new Date(row.updatedAt).getTime() > new Date(seenMap[item.id]).getTime()));

    return (
      <div className="space-y-1">
        {item ? (
          <button
            type="button"
            onClick={() => handleStudentClickItem(item)}
            className={`inline-flex w-full items-center justify-between gap-1.5 rounded-xl border px-3 py-2 text-left text-xs font-extrabold transition cursor-pointer ${
              done
                ? 'border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100'
                : isIncomplete
                  ? `border-rose-400 bg-rose-100 text-rose-900 hover:bg-rose-200 ${blinking ? 'animate-pulse ring-2 ring-rose-500/70' : ''}`
                  : 'border-violet-200 bg-violet-50 text-indigo-950 hover:bg-violet-100'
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
          <span className="inline-block rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700">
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

  // Inline / Form options grouped by Paper 1 & Paper 2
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

  // Filtered options inside the Add/Edit form based on selected Paper
  const formPaper = editingRow?.paper || 'Paper 2';
  const formQuizzes = quizzes.filter((q) => (formPaper === 'Paper 1' ? q.paper === 'Paper 1' : q.paper !== 'Paper 1'));
  const formMaterials = materialsAndVideos.filter((m) =>
    formPaper === 'Paper 1' ? m.paper === 'Paper 1' : m.paper !== 'Paper 1'
  );
  const formFlashcards = flashcards.filter((f) =>
    formPaper === 'Paper 1' ? f.paper === 'Paper 1' : f.paper !== 'Paper 1'
  );

  return (
    <section aria-labelledby="timetable-heading" className="clay-card p-5 sm:p-7 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-violet-700" aria-hidden="true" />
            <h3 id="timetable-heading" className="text-lg font-extrabold text-indigo-950">
              Study &amp; Quiz Timetable
            </h3>
          </div>
          <p className="mt-0.5 text-xs text-slate-600">
            {isInstructor
              ? 'Manage Paper 1 & Paper 2 schedules manually or auto-sync published quizzes to reflect to students.'
              : 'Click any quiz, material, video, or flashcard on a date to jump straight to it. Blinking items are newly uploaded; red items are incomplete.'}
          </p>
        </div>

        {isInstructor && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleAutoAddQuizzes}
              className="inline-flex items-center gap-1.5 rounded-full border border-violet-300 bg-violet-50 px-3.5 py-2 text-xs font-extrabold text-indigo-950 hover:bg-violet-100 cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5 text-violet-700" aria-hidden="true" />
              <span>Auto-Add Quizzes</span>
            </button>
            <button
              type="button"
              onClick={handleAutoAddFlashcards}
              className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-extrabold text-amber-950 hover:bg-amber-100 cursor-pointer"
            >
              <Layers className="h-3.5 w-3.5 text-amber-700" aria-hidden="true" />
              <span>Auto-Add Flashcards</span>
            </button>
            <button
              type="button"
              onClick={handleAutoAddMaterials}
              className="inline-flex items-center gap-1.5 rounded-full border border-sky-300 bg-sky-50 px-3.5 py-2 text-xs font-extrabold text-sky-950 hover:bg-sky-100 cursor-pointer"
            >
              <FileText className="h-3.5 w-3.5 text-sky-700" aria-hidden="true" />
              <span>Auto-Add Materials</span>
            </button>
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
      </div>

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

      {/* Admin Add / Edit Timetable Row Form */}
      {isInstructor && editingRow && (
        <form
          onSubmit={handleSaveRow}
          className="rounded-2xl border-2 border-violet-300 bg-violet-50/70 p-4 space-y-3"
        >
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-extrabold text-indigo-950">
              {rows.some((r) => r.id === editingRow.id) ? 'Edit Timetable Entry' : 'New Timetable Entry'}
            </h4>
            <button
              type="button"
              onClick={() => setEditingRow(null)}
              className="rounded-full p-1 text-slate-500 hover:bg-white cursor-pointer"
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
                onChange={(e) =>
                  setEditingRow((r) => ({
                    ...r,
                    paper: e.target.value,
                    quiz1Id: '',
                    quiz2Id: '',
                    resourceId: '',
                    flashcardId: '',
                  }))
                }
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
                  <option key={qt.id} value={qt.id}>
                    {qt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase text-slate-600">
                Paper 1 Subject
              </label>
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
              <label className="mb-1 block text-[11px] font-bold uppercase text-slate-600">
                Paper 2 Subject
              </label>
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
              <label className="mb-1 block text-[11px] font-bold uppercase text-slate-600">
                Subject Title *
              </label>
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
              <label className="mb-1 block text-[11px] font-bold uppercase text-slate-600">
                Quiz 1 (Day — {formPaper})
              </label>
              <select
                value={editingRow.quiz1Id || ''}
                onChange={(e) => setEditingRow((r) => ({ ...r, quiz1Id: e.target.value }))}
                className="clay-input min-h-10! py-1.5! text-xs!"
              >
                <option value="">— Select {formPaper} Quiz —</option>
                {formQuizzes.map((q) => (
                  <option key={q.id} value={q.id}>{q.title}</option>
                ))}
              </select>
              <input
                type="text"
                value={editingRow.quiz1Label || ''}
                onChange={(e) => setEditingRow((r) => ({ ...r, quiz1Label: e.target.value }))}
                placeholder="Or note (if no quiz linked)"
                className="clay-input mt-1.5 min-h-9! py-1! text-xs!"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase text-slate-600">
                Quiz 2 (Evening — {formPaper})
              </label>
              <select
                value={editingRow.quiz2Id || ''}
                onChange={(e) => setEditingRow((r) => ({ ...r, quiz2Id: e.target.value }))}
                className="clay-input min-h-10! py-1.5! text-xs!"
              >
                <option value="">— Select {formPaper} Quiz —</option>
                {formQuizzes.map((q) => (
                  <option key={q.id} value={q.id}>{q.title}</option>
                ))}
              </select>
              <input
                type="text"
                value={editingRow.quiz2Label || ''}
                onChange={(e) => setEditingRow((r) => ({ ...r, quiz2Label: e.target.value }))}
                placeholder="Or note (if no quiz linked)"
                className="clay-input mt-1.5 min-h-9! py-1! text-xs!"
              />
            </div>

            <div className="space-y-2">
              <div>
                <label className="mb-1 block text-[11px] font-bold uppercase text-slate-600">
                  Material / Video ({formPaper})
                </label>
                <select
                  value={editingRow.resourceId || ''}
                  onChange={(e) => setEditingRow((r) => ({ ...r, resourceId: e.target.value }))}
                  className="clay-input min-h-10! py-1.5! text-xs!"
                >
                  <option value="">— Select {formPaper} Material / Video —</option>
                  {formMaterials.map((m) => (
                    <option key={m.id} value={m.id}>
                      [{m.type.toUpperCase()}] {m.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold uppercase text-slate-600">
                  Flashcard ({formPaper})
                </label>
                <select
                  value={editingRow.flashcardId || ''}
                  onChange={(e) => setEditingRow((r) => ({ ...r, flashcardId: e.target.value }))}
                  className="clay-input min-h-10! py-1.5! text-xs!"
                >
                  <option value="">— Select {formPaper} Flashcard —</option>
                  {formFlashcards.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.keyword || f.subject || 'Untitled Card'}
                    </option>
                  ))}
                </select>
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
              <span>Save Timetable Entry</span>
            </button>
          </div>
        </form>
      )}

      {/* Timetable Table */}
      <div className="overflow-x-auto rounded-2xl border border-violet-200 bg-white">
        <table className="w-full min-w-[740px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-violet-200 bg-violet-50/80 font-mono text-[11px] font-extrabold uppercase tracking-wider text-indigo-950">
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Subject</th>
              <th className="px-4 py-3">Quiz 1 (Day)</th>
              <th className="px-4 py-3">Quiz 2 (Evening)</th>
              <th className="px-4 py-3">Material / Flashcard</th>
              {isInstructor && <th className="px-4 py-3 text-right">Actions</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-violet-100">
            {filteredRows.length === 0 ? (
              <tr>
                <td colSpan={isInstructor ? 6 : 5} className="px-4 py-8 text-center text-sm text-slate-500">
                  {isInstructor
                    ? 'No timetable entries yet. Click "Auto-Add Quizzes to Timetable" or "Add Manually" above.'
                    : 'Your professor has not published a timetable schedule for this section yet.'}
                </td>
              </tr>
            ) : (
              filteredRows.map((row) => {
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
                  <tr
                    key={row.id}
                    className={`transition ${blinking ? 'bg-amber-50/70' : 'hover:bg-violet-50/30'}`}
                  >
                    <td className="whitespace-nowrap px-4 py-3.5 align-top font-mono font-bold text-indigo-950">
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

                    <td className="px-4 py-3.5 align-top font-extrabold text-indigo-950">
                      {row.subject}
                    </td>

                    <td className="px-4 py-3.5 align-top min-w-[180px]">
                      {isInstructor ? (
                        renderQuizSelect(
                          row.quiz1Id,
                          (val) => updateRowInline(row.id, { quiz1Id: val }),
                          `Quiz 1 (Day) for ${row.subject}`
                        )
                      ) : (
                        renderQuizCell(row, row.quiz1Id, row.quiz1Label, 'Quiz 1 (Day)')
                      )}
                    </td>

                    <td className="px-4 py-3.5 align-top min-w-[180px]">
                      {isInstructor ? (
                        renderQuizSelect(
                          row.quiz2Id,
                          (val) => updateRowInline(row.id, { quiz2Id: val }),
                          `Quiz 2 (Evening) for ${row.subject}`
                        )
                      ) : (
                        renderQuizCell(row, row.quiz2Id, row.quiz2Label, 'Quiz 2 (Evening)')
                      )}
                    </td>

                    <td className="px-4 py-3.5 align-top space-y-1.5 min-w-[190px]">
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
                                  ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                                  : resBlinking
                                    ? 'animate-pulse border-amber-400 bg-amber-100 text-amber-950 ring-2 ring-amber-400'
                                    : 'border-sky-200 bg-sky-50 text-sky-900 hover:bg-sky-100'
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
                              className="inline-flex items-center gap-1.5 rounded-xl border border-violet-200 bg-violet-50 px-3 py-1.5 text-xs font-extrabold text-indigo-950 hover:bg-violet-100 cursor-pointer"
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
                      <td className="whitespace-nowrap px-4 py-3.5 align-top text-right">
                        <div className="inline-flex items-center gap-1">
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
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
