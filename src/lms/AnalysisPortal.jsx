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

export default function AnalysisPortal({
  currentStudent,
  students = [],
  weeklyActivity = [],
  diagnosis,
  isInstructor,
  onSelectStudentId,
  onJumpToPractice,
}) {
  const [quoteIdx, setQuoteIdx] = useState(0);
  const [lastQuoteText, setLastQuoteText] = useState('');

  const todayIso = new Date().toISOString().slice(0, 10);
  const quizResultsList = useMemo(() => {
    const history = Array.isArray(currentStudent?.quizHistory) ? currentStudent.quizHistory : [];
    if (history.length > 0) return history;
    // Fallback from quizResults map if quizHistory hasn't been populated yet
    const mapEntries = Object.entries(currentStudent?.quizResults || {}).map(([id, r]) => ({
      itemId: id,
      title: id,
      subject: diagnosis?.weakestSubject || 'Paper 2',
      pct: r.pct ?? r.score ?? 0,
      correctCount: r.correctCount ?? 0,
      totalQuestions: r.total ?? 20,
      is20Mark: (r.total ?? 0) === 20,
      dateIso: todayIso,
    }));
    return mapEntries;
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
            { label: 'Week 1', avgScore: Math.max(45, (currentStudent?.avgScore || 65) - 12), quizzes: 3 },
            { label: 'Week 2', avgScore: Math.max(50, (currentStudent?.avgScore || 65) - 6), quizzes: 4 },
            { label: 'Week 3', avgScore: currentStudent?.avgScore || 68, quizzes: 5 },
          ];
    const latest = weeks[weeks.length - 1] || { avgScore: 0 };
    const prev = weeks[weeks.length - 2] || latest;
    const delta = Math.round((latest.avgScore || 0) - (prev.avgScore || 0));
    const overallAvg = Math.round(
      weeks.reduce((sum, w) => sum + (w.avgScore || w.score || 0), 0) / weeks.length
    );
    return { weeks, latest, prev, delta, overallAvg };
  }, [weeklyActivity, currentStudent?.avgScore]);

  const subjectSplit = useMemo(() => {
    const all = diagnosis?.allSubjects || [];
    const strong = all.filter((s) => s.score >= 75);
    const weak = all.filter((s) => s.score < 75);
    return { strong, weak };
  }, [diagnosis]);

  const tier = getPerformanceTier(
    currentStudent?.avgScore || 0,
    currentStudent?.progress || 0
  );

  // Rotate motivational quote automatically when student performance level/progress changes without repeating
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
      {/* Header + Instructor Student Selector */}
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

      {/* D. Motivational Quotes (Dynamic by Performance Level, Non-Repeating) */}
      <section
        aria-label="Motivational Quote"
        className="clay-card-butter flex flex-wrap items-center justify-between gap-4 p-5"
      >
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
            <p className="mt-0.5 text-[11px] text-slate-600">
              {dailyStats.twentyMarkCount} attempted today
            </p>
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
              weeklyStats.delta >= 0
                ? 'bg-emerald-100 text-emerald-800'
                : 'bg-rose-100 text-rose-800'
            }`}
          >
            {weeklyStats.delta >= 0 ? `+${weeklyStats.delta}%` : `${weeklyStats.delta}%`} vs last week
          </span>
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-12">
          <div className="space-y-2.5 lg:col-span-7">
            {weeklyStats.weeks.map((wk, idx) => {
              const score = Math.round(wk.avgScore ?? wk.score ?? 0);
              const label = wk.label || wk.week || `Week ${idx + 1}`;
              return (
                <div key={label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-bold text-indigo-950">
                    <span>{label}</span>
                    <span className="font-mono text-violet-800">
                      {score}% avg • {wk.quizzes ?? wk.completed ?? 0} quizzes
                    </span>
                  </div>
                  <progress className="clay-progress" max={100} value={score} />
                </div>
              );
            })}
          </div>

          <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 lg:col-span-5">
            <p className="text-xs font-extrabold uppercase tracking-wider text-amber-900">
              Weekly Summary &amp; Lagging Topics
            </p>
            <p className="mt-2 text-sm font-bold text-indigo-950">
              Weekly Average: {weeklyStats.overallAvg}% • Accuracy: {currentStudent?.avgScore || 0}%
            </p>
            <p className="mt-2 text-xs leading-relaxed text-slate-700">
              Lagging focus this week:{' '}
              <strong className="text-rose-700">
                {subjectSplit.weak.length > 0
                  ? subjectSplit.weak.map((s) => `${s.name} (${s.score}%)`).join(', ')
                  : 'All subjects above 75%'}
              </strong>
            </p>
          </div>
        </div>
      </section>

      {/* C. Subject-wise Performance (Strong vs Weak Subjects & Topics Needing Attention) */}
      <section aria-labelledby="subject-perf-heading" className="clay-card p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-violet-700" aria-hidden="true" />
            <h4 id="subject-perf-heading" className="text-base font-extrabold text-indigo-950">
              C. Subject-wise Performance
            </h4>
          </div>
          <span className="text-xs font-bold text-slate-500">
            Strong (≥75%) vs Needs Attention (&lt;75%)
          </span>
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {/* Strong Subjects */}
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
                <li className="text-xs text-slate-600">
                  Complete quizzes to build strong subject mastery (≥75%).
                </li>
              )}
            </ul>
          </div>

          {/* Weak / Lagging Subjects */}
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
                    onClick={() => onJumpToPractice(diagnosis.guide.paper, diagnosis.weakestSubject)}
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
    </div>
  );
}
