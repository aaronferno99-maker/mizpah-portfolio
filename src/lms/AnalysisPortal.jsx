import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BarChart3,
  Calendar,
  CheckCircle2,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react';
import { titleText } from './itemTitle';

const MOTIVATION_POOL = {
  struggling: [
    'Every scholar starts with unfamiliar pages—focus on one lagging topic today and let steady repetition build your confidence.',
    'Low scores are simply a compass showing where to focus next. Take 15 minutes with flashcards on your weakest unit today.',
    'Progress in UGC-NET English comes from revisiting core texts slowly. You are building the foundation—keep going!',
  ],
  steady: [
    'You are gaining real momentum! Turning one lagging subject into a strength this week will lift your entire score.',
    'Consistency beats cramming—review your missed explanations today and watch your accuracy climb.',
    'Solid progress! Pair your daily 20-mark quiz with 10 revision cards to lock in authors, dates, and movements.',
  ],
  improving: [
    'Strong consistency and upward growth! Keep sharpening your analytical speed on Assertion-Reason and Match questions.',
    'Your dedication is paying off across multiple units—stay steady and polish your remaining focus topics.',
    'Impressive accuracy! You are building the exam temperament needed for UGC-NET JRF.',
  ],
  mastery: [
    'Outstanding mastery and consistency! Keep challenging yourself with timed 20-mark sets to stay razor-sharp.',
    'Remarkable command of the syllabus—your steady discipline is setting a benchmark for excellence.',
    'Top-tier performance! Maintain your daily revision rhythm so every literary movement stays effortless on exam day.',
  ],
};

function getPerformanceTier(avgPct, progressPct) {
  const combined = Math.round((avgPct + progressPct) / 2);
  if (combined >= 85) return 'mastery';
  if (combined >= 70) return 'improving';
  if (combined >= 50) return 'steady';
  return 'struggling';
}

const SIX_MONTH_WINDOW = [
  { key: '2027-01', label: 'Jan 2027' },
  { key: '2027-02', label: 'Feb 2027' },
  { key: '2027-03', label: 'Mar 2027' },
  { key: '2027-04', label: 'Apr 2027' },
  { key: '2027-05', label: 'May 2027' },
  { key: '2027-06', label: 'Jun 2027' },
];

export default function AnalysisPortal({
  currentStudent,
  students = [],
  weeklyActivity = [],
  diagnosis,
  isInstructor,
  onSelectStudentId,
  onJumpToPractice,
  onStartPreTest,
}) {
  const [quoteIdx, setQuoteIdx] = useState(0);
  const [lastQuoteText, setLastQuoteText] = useState('');

  const todayIso = new Date().toISOString().slice(0, 10);
  const quizResultsList = useMemo(() => {
    const history = Array.isArray(currentStudent?.quizHistory) ? currentStudent.quizHistory : [];
    if (history.length > 0) return history;
    const newestFirst = Object.entries(currentStudent?.quizResults || {}).sort(([, a], [, b]) =>
      (b.finishedAt || '').localeCompare(a.finishedAt || '')
    );
    return newestFirst.map(([id, r]) => ({
      itemId: id,
      title: r.title || id,
      subject: r.subject || diagnosis?.weakestSubject || 'Paper 2',
      pct: r.pct ?? r.score ?? 0,
      correctCount: r.correctCount ?? 0,
      totalQuestions: r.total ?? 20,
      is20Mark: r.daily || (r.total ?? 0) === 20,
      dateIso: r.finishedAt?.slice(0, 10) || todayIso,
    }));
  }, [currentStudent?.quizHistory, currentStudent?.quizResults, diagnosis?.weakestSubject, todayIso]);

  const dailyStats = useMemo(() => {
    const todays = quizResultsList.filter((q) => q.dateIso === todayIso);
    const twentyMarkList = todays.filter((q) => q.is20Mark || q.totalQuestions === 20);
    const regularList = todays.filter((q) => !q.is20Mark && q.totalQuestions !== 20);
    const attempted = todays.length;
    const accuracy = attempted
      ? Math.round(todays.reduce((s, q) => s + (q.pct || 0), 0) / attempted)
      : currentStudent?.avgScore || 0;
    const latest20Mark = twentyMarkList[0] || quizResultsList.find((q) => q.is20Mark);
    const regularAvg = regularList.length
      ? Math.round(regularList.reduce((s, q) => s + (q.pct || 0), 0) / regularList.length)
      : attempted
      ? accuracy
      : currentStudent?.avgScore || 0;

    return {
      attempted,
      accuracy,
      latest20Mark,
      twentyMarkCount: twentyMarkList.length,
      regularAvg,
      regularCount: regularList.length,
      overallStatus:
        accuracy >= 80
          ? 'Excellent Daily Pace'
          : accuracy >= 60
          ? 'Steady Daily Progress'
          : 'Needs Daily Revision',
    };
  }, [quizResultsList, todayIso, currentStudent?.avgScore]);

  const weeklyStats = useMemo(() => {
    const weeks =
      weeklyActivity?.length > 0
        ? weeklyActivity
        : [
            { label: 'Week 1', avgScore: Math.max(45, (currentStudent?.avgScore || 65) - 12), completions: 3 },
            { label: 'Week 2', avgScore: Math.max(50, (currentStudent?.avgScore || 65) - 6), completions: 4 },
            { label: 'Week 3', avgScore: currentStudent?.avgScore || 68, completions: 5 },
          ];
    const normalized = weeks.map((w, idx) => ({
      label: w.label || w.day || `Week ${idx + 1}`,
      score: Math.round(w.avgScore ?? w.score ?? Math.min(100, Math.round((w.completions || 10) * 4))),
      quizzes: w.quizzes ?? w.completions ?? 0,
    }));
    const latest = normalized[normalized.length - 1] || { score: 0 };
    const prev = normalized[normalized.length - 2] || latest;
    const delta = Math.round((latest.score || 0) - (prev.score || 0));
    const overallAvg = Math.round(
      normalized.reduce((sum, w) => sum + (w.score || 0), 0) / normalized.length
    );
    return { weeks: normalized, delta, overallAvg };
  }, [weeklyActivity, currentStudent?.avgScore]);

  const subjectSplit = useMemo(() => {
    const all = diagnosis?.allSubjects || [];
    const strong = all.filter((s) => s.score >= 75);
    const weak = all.filter((s) => s.score < 75);
    return { strong, weak };
  }, [diagnosis]);

  const tier = getPerformanceTier(currentStudent?.avgScore || 0, currentStudent?.progress || 0);

  useEffect(() => {
    const pool = MOTIVATION_POOL[tier] || MOTIVATION_POOL.steady;
    let nextIdx = (quoteIdx + 1) % pool.length;
    if (pool[nextIdx] === lastQuoteText && pool.length > 1) {
      nextIdx = (nextIdx + 1) % pool.length;
    }
    setQuoteIdx(nextIdx);
    setLastQuoteText(pool[nextIdx]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tier, currentStudent?.progress, currentStudent?.avgScore, currentStudent?.id]);

  const activeQuote = (MOTIVATION_POOL[tier] || MOTIVATION_POOL.steady)[quoteIdx] || MOTIVATION_POOL.steady[0];

  return (
    <div className="space-y-5">
      <div className="clay-card flex flex-wrap items-center justify-between gap-3 p-5">
        <div>
          <h3 className="text-lg font-extrabold text-indigo-950">
            Analysis Portal — {currentStudent?.name || 'Student'}
          </h3>
          <p className="text-xs text-slate-600">
            Daily &amp; weekly progress, subject-wise strengths &amp; gaps, and tailored motivation.
          </p>
        </div>
        {isInstructor && students.length > 0 && (
          <div className="flex items-center gap-2">
            <label htmlFor="analysis-student-select" className="text-xs font-bold text-violet-800">
              Inspect Student:
            </label>
            <select
              id="analysis-student-select"
              value={currentStudent?.id || ''}
              onChange={(e) => onSelectStudentId?.(e.target.value)}
              className="clay-input min-h-9! w-auto! rounded-full! py-1! text-xs!"
            >
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.progress}%)
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* 150-Mark Diagnostic Pre-Test & 6-Month Record (through June 2027) */}
      <section aria-label="Diagnostic Pre-Test and 6-Month Tracker" className="clay-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-mono text-[11px] font-extrabold uppercase tracking-wider text-violet-700">
              150-Mark Diagnostic Baseline &amp; 6-Month Progress (Through June 2027)
            </p>
            <h4 className="text-base font-extrabold text-indigo-950">
              Pre-Test Comparison &amp; Subject Strength Diagnosis
            </h4>
          </div>
          {!isInstructor && onStartPreTest && (
            <button
              type="button"
              onClick={onStartPreTest}
              className="clay-pill-purple px-4 py-2 text-xs font-extrabold cursor-pointer"
            >
              {currentStudent?.preTestBaseline ? 'Retake 150-Mark Pre-Test' : 'Take 150-Mark Pre-Test'}
            </button>
          )}
        </div>

        {currentStudent?.preTestBaseline ? (
          (() => {
            const base = currentStudent.preTestBaseline;
            const currentPct = currentStudent.avgScore || base.pct;
            const projectedOutOf150 = Math.round((currentPct / 100) * 150);
            const deltaMarks = projectedOutOf150 - base.scoreOutOf150;
            const monthlyMap = currentStudent.monthlyProgress || {};
            const currentMonthKey = new Date().toISOString().slice(0, 7);

            return (
              <div className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="rounded-2xl border border-violet-200 bg-violet-50/70 p-3.5">
                    <p className="text-[11px] font-bold uppercase text-violet-800">Pre-Test Baseline</p>
                    <p className="mt-1 text-2xl font-black text-indigo-950">
                      {base.scoreOutOf150} / 150
                    </p>
                    <p className="text-[11px] text-slate-600">{base.pct}% on {base.dateIso}</p>
                  </div>
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3.5">
                    <p className="text-[11px] font-bold uppercase text-emerald-800">Current Standing</p>
                    <p className="mt-1 text-2xl font-black text-indigo-950">
                      {projectedOutOf150} / 150
                    </p>
                    <p className={`text-[11px] font-extrabold ${deltaMarks >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                      {deltaMarks >= 0 ? `+${deltaMarks}` : deltaMarks} marks vs Pre-Test
                    </p>
                  </div>
                  <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-3.5">
                    <p className="text-[11px] font-bold uppercase text-amber-800">Upper-Hand / Weak</p>
                    <p className="mt-1 text-xs font-extrabold text-emerald-800">
                      Upper-hand: {base.strongSubjects?.[0]?.name || 'Building'}
                    </p>
                    <p className="mt-0.5 text-xs font-extrabold text-rose-800">
                      Weak: {base.weakSubjects?.[0]?.name || 'None below 65%'}
                    </p>
                  </div>
                </div>

                <div>
                  <p className="mb-2 text-xs font-extrabold text-indigo-950">
                    6-Month Comparison Record (Jan 2027 – June 2027)
                  </p>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
                    {SIX_MONTH_WINDOW.map((m) => {
                      const val =
                        monthlyMap[m.key] ??
                        (m.key <= currentMonthKey ? currentPct : null);
                      const diff = val !== null ? val - base.pct : null;
                      return (
                        <div
                          key={m.key}
                          className="rounded-xl border border-violet-100 bg-[#fdf9f6] p-2.5 text-center"
                        >
                          <p className="font-mono text-[10px] font-bold text-slate-500">{m.label}</p>
                          <p className="mt-1 text-base font-black text-indigo-950">
                            {val !== null ? `${val}%` : '—'}
                          </p>
                          {diff !== null && (
                            <p className={`text-[10px] font-extrabold ${diff >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                              {diff >= 0 ? `+${diff}%` : `${diff}%`} vs Pre
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })()
        ) : (
          <p className="rounded-2xl border border-dashed border-violet-300 bg-violet-50/50 p-4 text-xs font-medium text-slate-700">
            {isInstructor
              ? 'This student has not completed the 150-mark Diagnostic Pre-Test yet.'
              : 'Take the 150-mark Diagnostic Pre-Test to identify your weak and upper-hand subjects and start your 6-month progress record through June 2027.'}
          </p>
        )}
      </section>

      {/* D. Motivational Quotes */}
      <section aria-label="Motivational Quote" className="clay-card-butter flex flex-wrap items-center justify-between gap-4 p-5">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-amber-300/80 text-amber-950">
            <Sparkles className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <p className="font-mono text-[11px] font-extrabold uppercase tracking-wider text-amber-900">
              Personalised Motivation • {tier === 'struggling' ? 'Encouragement' : tier === 'steady' ? 'Building Momentum' : tier === 'improving' ? 'Consistent Growth' : 'High Mastery'}
            </p>
            <p className="mt-1 text-sm font-bold leading-relaxed text-indigo-950">
              &ldquo;{activeQuote}&rdquo;
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            const pool = MOTIVATION_POOL[tier] || MOTIVATION_POOL.steady;
            const next = (quoteIdx + 1) % pool.length;
            setQuoteIdx(next);
            setLastQuoteText(pool[next]);
          }}
          className="rounded-full border border-amber-400/60 bg-white px-3.5 py-1.5 text-xs font-extrabold text-amber-950 hover:bg-amber-50 cursor-pointer"
        >
          Next Message
        </button>
      </section>

      {/* A. Daily Progress Report */}
      <section aria-labelledby="daily-report-heading" className="clay-card p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-violet-700" aria-hidden="true" />
            <h4 id="daily-report-heading" className="text-base font-extrabold text-indigo-950">
              A. Daily Progress Report
            </h4>
          </div>
          <span className="rounded-full bg-violet-100 px-3 py-1 text-xs font-extrabold text-violet-900">
            {dailyStats.overallStatus}
          </span>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-violet-100 bg-[#fdf9f6] p-4">
            <p className="text-[11px] font-bold uppercase text-slate-500">20-Mark Quiz Score</p>
            <p className="mt-1 text-2xl font-black text-indigo-950">
              {dailyStats.latest20Mark
                ? `${Math.round((dailyStats.latest20Mark.pct / 100) * 20)} / 20`
                : 'Not attempted'}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-600">{dailyStats.twentyMarkCount} attempted today</p>
          </div>
          <div className="rounded-2xl border border-violet-100 bg-[#fdf9f6] p-4">
            <p className="text-[11px] font-bold uppercase text-slate-500">Regular Quizzes</p>
            <p className="mt-1 text-2xl font-black text-indigo-950">{dailyStats.regularAvg}%</p>
            <p className="mt-0.5 text-[11px] text-slate-600">
              {dailyStats.regularCount} regular quiz{dailyStats.regularCount === 1 ? '' : 'zes'} today
            </p>
          </div>
          <div className="rounded-2xl border border-violet-100 bg-[#fdf9f6] p-4">
            <p className="text-[11px] font-bold uppercase text-slate-500">Quizzes Attempted Today</p>
            <p className="mt-1 text-2xl font-black text-indigo-950">{dailyStats.attempted}</p>
            <p className="mt-0.5 text-[11px] text-slate-600">
              Total completed: {currentStudent?.completedIds?.length || 0}
            </p>
          </div>
          <div className="rounded-2xl border border-violet-100 bg-[#fdf9f6] p-4">
            <p className="text-[11px] font-bold uppercase text-slate-500">Daily Accuracy</p>
            <p className="mt-1 text-2xl font-black text-emerald-700">{dailyStats.accuracy}%</p>
            <p className="mt-0.5 text-[11px] text-slate-600">Auto-updated from quiz results</p>
          </div>
        </div>
      </section>

      {/* B. Weekly Progress Report */}
      <section aria-labelledby="weekly-report-heading" className="clay-card p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-violet-700" aria-hidden="true" />
            <h4 id="weekly-report-heading" className="text-base font-extrabold text-indigo-950">
              B. Weekly Progress Report
            </h4>
          </div>
          <span
            className={`rounded-full px-3 py-1 text-xs font-extrabold ${
              weeklyStats.delta >= 0 ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
            }`}
          >
            {weeklyStats.delta >= 0 ? `+${weeklyStats.delta}%` : `${weeklyStats.delta}%`} vs last period
          </span>
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-12">
          <div className="space-y-2.5 lg:col-span-7">
            {weeklyStats.weeks.map((wk) => (
              <div key={wk.label} className="space-y-1">
                <div className="flex items-center justify-between text-xs font-bold text-indigo-950">
                  <span>{wk.label}</span>
                  <span className="font-mono text-violet-800">
                    {wk.score}% avg • {wk.quizzes} completed
                  </span>
                </div>
                <progress className="clay-progress" max={100} value={wk.score} />
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 lg:col-span-5">
            <p className="text-xs font-extrabold uppercase tracking-wider text-amber-900">
              Weekly Summary &amp; Lagging Topics
            </p>
            <p className="mt-2 text-sm font-bold text-indigo-950">
              Average: {weeklyStats.overallAvg}% • Accuracy: {currentStudent?.avgScore || 0}%
            </p>
            <p className="mt-2 text-xs leading-relaxed text-slate-700">
              Lagging focus:{' '}
              <strong className="text-rose-700">
                {subjectSplit.weak.length > 0
                  ? subjectSplit.weak.map((s) => `${s.name} (${s.score}%)`).join(', ')
                  : 'All subjects above 75%'}
              </strong>
            </p>
          </div>
        </div>
      </section>

      {/* C. Subject-wise Performance */}
      <section aria-labelledby="subject-perf-heading" className="clay-card p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-violet-700" aria-hidden="true" />
            <h4 id="subject-perf-heading" className="text-base font-extrabold text-indigo-950">
              C. Subject-wise Performance
            </h4>
          </div>
          <span className="text-xs font-bold text-slate-500">Strong (≥75%) vs Needs Attention (&lt;75%)</span>
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4">
            <p className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-emerald-900">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
              <span>Strong Subjects ({subjectSplit.strong.length})</span>
            </p>
            <ul className="mt-3 space-y-2" role="list">
              {subjectSplit.strong.length > 0 ? (
                subjectSplit.strong.map((s) => (
                  <li key={s.name} className="space-y-1">
                    <div className="flex justify-between text-xs font-bold text-indigo-950">
                      <span>{s.name}</span>
                      <span className="font-mono text-emerald-700">{s.score}%</span>
                    </div>
                    <progress className="clay-progress" max={100} value={s.score} />
                  </li>
                ))
              ) : (
                <li className="text-xs text-slate-600">Complete quizzes to build strong subject mastery (≥75%).</li>
              )}
            </ul>
          </div>

          <div className="rounded-2xl border border-rose-200 bg-rose-50/60 p-4">
            <p className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-rose-900">
              <AlertTriangle className="h-4 w-4 text-rose-600" aria-hidden="true" />
              <span>Subjects &amp; Topics Needing Attention ({subjectSplit.weak.length})</span>
            </p>
            <ul className="mt-3 space-y-2.5" role="list">
              {subjectSplit.weak.length > 0 ? (
                subjectSplit.weak.map((s) => (
                  <li key={s.name} className="space-y-1">
                    <div className="flex justify-between text-xs font-bold text-indigo-950">
                      <span>{s.name}</span>
                      <span className="font-mono text-rose-700">{s.score}%</span>
                    </div>
                    <progress className="clay-progress" max={100} value={s.score} />
                  </li>
                ))
              ) : (
                <li className="flex items-center gap-1.5 text-xs font-semibold text-emerald-800">
                  <Award className="h-4 w-4" aria-hidden="true" />
                  <span>Great job! No lagging subjects right now.</span>
                </li>
              )}
            </ul>

            {diagnosis?.guide && (
              <div className="mt-4 border-t border-rose-200/80 pt-3">
                <p className="text-xs font-bold text-rose-950">
                  Focus Tip ({diagnosis.weakestSubject}): {diagnosis.guide.tip}
                </p>
                {onJumpToPractice && (
                  <button
                    type="button"
                    onClick={() => onJumpToPractice(diagnosis.guide.paper)}
                    className="clay-pill-purple mt-2.5 inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-extrabold cursor-pointer"
                  >
                    <Target className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{diagnosis.guide.actionLabel}</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* D. All Test Result Scores */}
      <section aria-label="All Test Result Scores" className="clay-card p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-base font-extrabold text-indigo-950">
              D. All Test Result Scores ({quizResultsList.length})
            </h4>
            <p className="text-xs text-slate-600">
              Complete record of every quiz and test taken with score and positive remark.
            </p>
          </div>
        </div>

        {quizResultsList.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-violet-200 bg-violet-50/40 p-4 text-xs text-slate-600">
            No tests completed yet. Once you finish a quiz, your score and remark will appear here.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-violet-200 bg-white">
            <table className="w-full min-w-[540px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-violet-200 bg-violet-50/80 font-mono text-[11px] font-extrabold uppercase tracking-wider text-indigo-950">
                  <th className="px-4 py-2.5">Test Title</th>
                  <th className="px-4 py-2.5">Subject</th>
                  <th className="px-4 py-2.5">Date</th>
                  <th className="px-4 py-2.5">Score</th>
                  <th className="px-4 py-2.5">Comment</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-violet-100">
                {quizResultsList.map((r, idx) => {
                  const pct = Number(r.pct) || 0;
                  const comment = pct >= 85 ? 'Best' : pct >= 70 ? 'Great' : pct >= 50 ? 'Good' : 'Promising';
                  return (
                    <tr key={`${r.itemId || r.title}-${idx}`} className="hover:bg-violet-50/30">
                      <td className="px-4 py-2.5 font-extrabold text-indigo-950">{titleText(r.title)}</td>
                      <td className="px-4 py-2.5 text-slate-600">{r.subject || 'Paper 2'}</td>
                      <td className="px-4 py-2.5 font-mono text-slate-500">{r.dateIso || '—'}</td>
                      <td className="px-4 py-2.5 font-mono font-bold text-indigo-950">
                        {pct}% ({r.correctCount ?? 0}/{r.totalQuestions ?? 20})
                      </td>
                      <td className="px-4 py-2.5">
                        <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-800">
                          {comment}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
