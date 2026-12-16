import { useMemo, useState } from 'react';
import {
  AlertCircle,
  BellRing,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Edit3,
  FileText,
  Plus,
  Save,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import { PAPERS } from './syllabus';

const WEEKLY_TIERS = [
  { id: '150', label: 'Weekly Quiz 150 Marks', marks: 150, tone: 'bg-violet-100 text-violet-900 border-violet-300' },
  { id: '20', label: '20 Marks', marks: 20, tone: 'bg-rose-100 text-rose-900 border-rose-300' },
  { id: '50', label: '50 Marks', marks: 50, tone: 'bg-amber-100 text-amber-900 border-amber-300' },
];

function createEmptyRow() {
  return {
    id: `tt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    date: new Date().toISOString().slice(0, 10),
    subject: '',
    quiz1Id: '',
    quiz1Label: '',
    quiz2Id: '',
    quiz2Label: '',
    resourceId: '',
    resourceLabel: '',
    weeklyMarks: '20',
    updatedAt: new Date().toISOString(),
  };
}

export default function LmsTimetable({
  timetable = [],
  contents = [],
  isInstructor = false,
  currentStudent = null,
  onUpdateTimetable,
  onOpenContent,
  onMarkTimetableSeen,
  onNavigateWeeklyTier,
}) {
  const [editingRow, setEditingRow] = useState(null);
  const [activeTier, setActiveTier] = useState('all');

  const quizzes = useMemo(() => contents.filter((c) => c.type === 'quiz'), [contents]);
  const paper1Quizzes = useMemo(() => quizzes.filter((c) => c.paper === 'Paper 1'), [quizzes]);
  const paper2Quizzes = useMemo(() => quizzes.filter((c) => c.paper !== 'Paper 1'), [quizzes]);
  const materialsAndVideos = useMemo(
    () => contents.filter((c) => c.type === 'material' || c.type === 'ppt' || c.type === 'video'),
    [contents]
  );
  const paper1Resources = useMemo(() => materialsAndVideos.filter((c) => c.paper === 'Paper 1'), [materialsAndVideos]);
  const paper2Resources = useMemo(() => materialsAndVideos.filter((c) => c.paper !== 'Paper 1'), [materialsAndVideos]);

  const allPaperSubjects = useMemo(() => {
    const out = [];
    for (const p of PAPERS) {
      for (const u of p.units) {
        const unitLabel = `${p.label} • ${u.numeral ? `Unit ${u.numeral}: ` : ''}${u.name}`;
        out.push(unitLabel);
        for (const sub of u.subtopics || []) {
          out.push(`${p.label} • ${u.name} — ${sub}`);
        }
      }
    }
    return out;
  }, []);

  const completedSet = useMemo(() => new Set(currentStudent?.completedIds || []), [currentStudent?.completedIds]);
  const seenMap = useMemo(() => currentStudent?.timetableSeenAt || {}, [currentStudent?.timetableSeenAt]);
  const quizResults = currentStudent?.quizResults || {};

  // Merge explicit timetable rows with any newly uploaded items that have a timetableDate
  const rows = useMemo(() => {
    const list = Array.isArray(timetable) ? [...timetable] : [];
    return list.sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
  }, [timetable]);

  const filteredRows = useMemo(() => {
    if (activeTier === 'all') return rows;
    return rows.filter((r) => String(r.weeklyMarks || '20') === activeTier);
  }, [rows, activeTier]);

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

  const handleDeleteRow = (rowId) => {
    if (!window.confirm('Remove this timetable entry?')) return;
    onUpdateTimetable(rows.filter((r) => r.id !== rowId));
  };

  const resolveItem = (itemId) => contents.find((c) => c.id === itemId) || null;

  const isRowBlinking = (row) => {
    if (isInstructor) return false;
    const itemsToCheck = [row.quiz1Id, row.quiz2Id, row.resourceId].filter(Boolean);
    if (!itemsToCheck.length) return false;
    // Blink if any linked item hasn't been clicked/seen since row.updatedAt AND isn't completed yet
    return itemsToCheck.some((id) => {
      if (completedSet.has(id)) return false;
      const seenAt = seenMap[id];
      if (!seenAt) return true;
      return row.updatedAt && new Date(row.updatedAt).getTime() > new Date(seenAt).getTime();
    });
  };

  const handleStudentClickItem = (row, item) => {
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
    const blinking = !isInstructor && item && !done && (!seenMap[item.id] || (row.updatedAt && new Date(row.updatedAt).getTime() > new Date(seenMap[item.id]).getTime()));

    return (
      <div className="space-y-1">
        {item ? (
          <button
            type="button"
            onClick={() => handleStudentClickItem(row, item)}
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
              ? 'Add or edit daily schedules, link Day/Evening quizzes & study materials, and organize Weekly Quizzes.'
              : 'Click any quiz, material, or video on a date to jump straight to it. Blinking items are newly uploaded; red items are incomplete.'}
          </p>
        </div>

        {isInstructor && (
          <button
            type="button"
            onClick={() => setEditingRow(createEmptyRow())}
            className="clay-pill-purple inline-flex items-center gap-1.5 px-4 py-2 text-xs font-extrabold cursor-pointer"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add Timetable Row</span>
          </button>
        )}
      </div>

      {/* Weekly Quiz Sections: 150 Marks | 20 Marks | 50 Marks */}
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
          All Scheduled ({rows.length})
        </button>
        {WEEKLY_TIERS.map((tier) => {
          const count = rows.filter((r) => String(r.weeklyMarks || '20') === tier.id).length;
          const active = activeTier === tier.id;
          return (
            <button
              key={tier.id}
              type="button"
              onClick={() => {
                setActiveTier(tier.id);
                if (onNavigateWeeklyTier && !isInstructor) {
                  // Allow filtering right here without leaving overview
                }
              }}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-extrabold transition cursor-pointer ${
                active ? 'border-indigo-950 bg-indigo-950 text-white' : tier.tone
              }`}
            >
              {tier.label} ({count})
            </button>
          );
        })}
        {onNavigateWeeklyTier && (
          <button
            type="button"
            onClick={() => onNavigateWeeklyTier(activeTier === 'all' ? '20' : activeTier)}
            className="ms-auto text-xs font-extrabold text-violet-700 hover:underline cursor-pointer"
          >
            Open in Quizzes Section →
          </button>
        )}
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
              <label className="mb-1 block text-[11px] font-bold uppercase text-slate-600">
                Subject (Paper 1 &amp; Paper 2) *
              </label>
              <select
                value={allPaperSubjects.includes(editingRow.subject) ? editingRow.subject : ''}
                onChange={(e) => {
                  if (e.target.value) setEditingRow((r) => ({ ...r, subject: e.target.value }));
                }}
                className="clay-input min-h-10! py-1.5! text-xs!"
              >
                <option value="">— Pick Paper 1 / Paper 2 Subject —</option>
                <optgroup label="Paper 1 Sources">
                  {allPaperSubjects.filter((s) => s.startsWith('Paper 1')).map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </optgroup>
                <optgroup label="Paper 2 Sources">
                  {allPaperSubjects.filter((s) => s.startsWith('Paper 2')).map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </optgroup>
              </select>
              <input
                type="text"
                required
                value={editingRow.subject}
                onChange={(e) => setEditingRow((r) => ({ ...r, subject: e.target.value }))}
                placeholder="Or type custom subject..."
                className="clay-input mt-1.5 min-h-9! py-1! text-xs!"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase text-slate-600">Weekly Quiz Section</label>
              <select
                value={editingRow.weeklyMarks || '20'}
                onChange={(e) => setEditingRow((r) => ({ ...r, weeklyMarks: e.target.value }))}
                className="clay-input min-h-10! py-1.5! text-xs!"
              >
                <option value="20">20 Marks</option>
                <option value="50">50 Marks</option>
                <option value="150">Weekly Quiz 150 Marks</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase text-slate-600">Quiz 1 (Day)</label>
              <select
                value={editingRow.quiz1Id || ''}
                onChange={(e) => setEditingRow((r) => ({ ...r, quiz1Id: e.target.value }))}
                className="clay-input min-h-10! py-1.5! text-xs!"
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
              <input
                type="text"
                value={editingRow.quiz1Label || ''}
                onChange={(e) => setEditingRow((r) => ({ ...r, quiz1Label: e.target.value }))}
                placeholder="Or note (if no quiz linked)"
                className="clay-input mt-1.5 min-h-9! py-1! text-xs!"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase text-slate-600">Quiz 2 (Evening)</label>
              <select
                value={editingRow.quiz2Id || ''}
                onChange={(e) => setEditingRow((r) => ({ ...r, quiz2Id: e.target.value }))}
                className="clay-input min-h-10! py-1.5! text-xs!"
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
              <input
                type="text"
                value={editingRow.quiz2Label || ''}
                onChange={(e) => setEditingRow((r) => ({ ...r, quiz2Label: e.target.value }))}
                placeholder="Or note (if no quiz linked)"
                className="clay-input mt-1.5 min-h-9! py-1! text-xs!"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase text-slate-600">
                Material / Video Source (Paper 1 &amp; 2)
              </label>
              <select
                value={editingRow.resourceId || ''}
                onChange={(e) => setEditingRow((r) => ({ ...r, resourceId: e.target.value }))}
                className="clay-input min-h-10! py-1.5! text-xs!"
              >
                <option value="">— Select Paper 1 / Paper 2 Source —</option>
                {paper1Resources.length > 0 && (
                  <optgroup label="Paper 1 Materials & Videos">
                    {paper1Resources.map((m) => (
                      <option key={m.id} value={m.id}>
                        [{m.type.toUpperCase()}] {m.title}
                      </option>
                    ))}
                  </optgroup>
                )}
                {paper2Resources.length > 0 && (
                  <optgroup label="Paper 2 Materials & Videos">
                    {paper2Resources.map((m) => (
                      <option key={m.id} value={m.id}>
                        [{m.type.toUpperCase()}] {m.title}
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>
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
        <table className="w-full min-w-[680px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-violet-200 bg-violet-50/80 font-mono text-[11px] font-extrabold uppercase tracking-wider text-indigo-950">
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Subject</th>
              <th className="px-4 py-3">Quiz 1 (Day)</th>
              <th className="px-4 py-3">Quiz 2 (Evening)</th>
              <th className="px-4 py-3">Source Material / Video</th>
              {isInstructor && <th className="px-4 py-3 text-right">Actions</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-violet-100">
            {filteredRows.length === 0 ? (
              <tr>
                <td colSpan={isInstructor ? 6 : 5} className="px-4 py-8 text-center text-sm text-slate-500">
                  {isInstructor
                    ? 'No timetable entries yet. Click "Add Timetable Row" above to schedule Date, Subject, Quiz 1 (Day), and Quiz 2 (Evening).'
                    : 'Your professor has not published a timetable schedule for this section yet.'}
                </td>
              </tr>
            ) : (
              filteredRows.map((row) => {
                const blinking = isRowBlinking(row);
                const resItem = row.resourceId ? resolveItem(row.resourceId) : null;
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
                    className={`transition ${
                      blinking ? 'bg-amber-50/70' : 'hover:bg-violet-50/30'
                    }`}
                  >
                    <td className="whitespace-nowrap px-4 py-3.5 align-top font-mono font-bold text-indigo-950">
                      <div className="flex items-center gap-1.5">
                        {blinking && (
                          <BellRing className="h-4 w-4 animate-bounce text-rose-600" aria-label="New upload" />
                        )}
                        <span>{row.date}</span>
                      </div>
                      <span className="mt-1 inline-block rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-extrabold text-violet-800">
                        {row.weeklyMarks === '150' ? 'Weekly 150M' : `${row.weeklyMarks || '20'} Marks`}
                      </span>
                    </td>

                    <td className="px-4 py-3.5 align-top font-extrabold text-indigo-950">
                      {row.subject}
                    </td>

                    <td className="px-4 py-3.5 align-top">
                      {renderQuizCell(row, row.quiz1Id, row.quiz1Label, 'Quiz 1 (Day)')}
                    </td>

                    <td className="px-4 py-3.5 align-top">
                      {renderQuizCell(row, row.quiz2Id, row.quiz2Label, 'Quiz 2 (Evening)')}
                    </td>

                    <td className="px-4 py-3.5 align-top">
                      {resItem ? (
                        <button
                          type="button"
                          onClick={() => handleStudentClickItem(row, resItem)}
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
                          <span className="max-w-[160px] truncate">{resItem.title}</span>
                          {resBlinking && (
                            <span className="rounded-full bg-amber-600 px-1.5 py-0.5 text-[9px] font-black text-white">
                              New
                            </span>
                          )}
                        </button>
                      ) : (
                        <span className="text-slate-400">{row.resourceLabel || '—'}</span>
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
