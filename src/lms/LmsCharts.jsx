import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';

const LEVEL_META = [
  { key: 'Scholar', label: 'Level 5 • Scholar', color: '#8b5cf6' },
  { key: 'Proficient', label: 'Level 4 • Proficient', color: '#f472b6' },
  { key: 'Intermediate', label: 'Level 3 • Intermediate', color: '#facc15' },
  { key: 'Beginner', label: 'Level 2 • Beginner', color: '#86efac' },
];

const BAR_PALETTE = [
  '#a78bfa',
  '#f472b6',
  '#fb923c',
  '#facc15',
  '#86efac',
  '#60a5fa',
  '#c084fc',
];

export default function LmsCharts({ weeklyActivity, students }) {
  const [chartMode, setChartMode] = useState('students');
  const [hoveredBarIdx, setHoveredBarIdx] = useState(null);
  const [hoveredSlice, setHoveredSlice] = useState(null);

  const barItems = useMemo(() => {
    if (chartMode === 'weekly') {
      const maxHours = 6;
      return weeklyActivity.map((d, idx) => ({
        label: d.day,
        value: d.hours,
        unit: `${d.hours}h`,
        pct: Math.min(100, Math.round((d.hours / maxHours) * 100)),
        detail: `${d.completions} tasks completed`,
        color: d.color || BAR_PALETTE[idx % BAR_PALETTE.length],
      }));
    }
    return students.slice(0, 7).map((s, idx) => ({
      label: s.firstName,
      value: s.progress,
      unit: `${s.progress}%`,
      pct: Math.max(12, Math.min(100, s.progress)),
      detail: `${s.level} • Avg Quiz ${s.avgScore}%`,
      color: BAR_PALETTE[idx % BAR_PALETTE.length],
    }));
  }, [chartMode, students, weeklyActivity]);

  // Compute live level distribution for Donut / Pie Chart
  const levelSlices = useMemo(() => {
    const total = Math.max(1, students.length);
    let runningAngle = 0;
    return LEVEL_META.map((meta) => {
      const count = students.filter((s) => s.level === meta.key).length;
      const pct = Math.round((count / total) * 100);
      const start = runningAngle;
      const sweep = (count / total) * 360;
      runningAngle += sweep;
      return {
        ...meta,
        count,
        pct,
        start,
        end: runningAngle,
      };
    });
  }, [students]);

  const conicGradient = useMemo(() => {
    const stops = levelSlices
      .filter((s) => s.count > 0)
      .map((s) => `${s.color} ${s.start.toFixed(1)}deg ${s.end.toFixed(1)}deg`)
      .join(', ');
    return stops ? `conic-gradient(${stops})` : 'conic-gradient(#c4b5fd 0deg 360deg)';
  }, [levelSlices]);

  const avgClassProgress = useMemo(() => {
    if (!students.length) return 0;
    return Math.round(students.reduce((acc, s) => acc + s.progress, 0) / students.length);
  }, [students]);

  return (
    <div className="grid gap-5 lg:grid-cols-12">
      {/* Left Card: 3D Clay Analytical Bar Chart */}
      <section
        aria-labelledby="bar-chart-heading"
        className="clay-card min-w-0 p-5 sm:p-6 lg:col-span-7"
      >
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 id="bar-chart-heading" className="text-base font-extrabold text-indigo-950">
              Student Progress Overview
            </h3>
            <p className="text-xs text-slate-500">
              {chartMode === 'students'
                ? 'Individual course completion & mastery progress'
                : 'Weekly cohort learning hours across modules'}
            </p>
          </div>

          <div className="flex items-center gap-1 rounded-full bg-violet-50 p-1">
            <button
              type="button"
              onClick={() => setChartMode('students')}
              className={`rounded-full px-3 py-1 text-xs font-bold transition-colors cursor-pointer ${
                chartMode === 'students'
                  ? 'bg-white text-violet-800 shadow-sm'
                  : 'text-slate-600 hover:text-indigo-950'
              }`}
            >
              By Student
            </button>
            <button
              type="button"
              onClick={() => setChartMode('weekly')}
              className={`rounded-full px-3 py-1 text-xs font-bold transition-colors cursor-pointer ${
                chartMode === 'weekly'
                  ? 'bg-white text-violet-800 shadow-sm'
                  : 'text-slate-600 hover:text-indigo-950'
              }`}
            >
              This Week
            </button>
          </div>
        </div>

        {/* Visual Bar Graph with Y-axis */}
        <div className="flex items-end gap-3 pt-4">
          <div
            aria-hidden="true"
            className="flex h-44 flex-col justify-between pb-6 text-[11px] font-semibold text-slate-400"
          >
            <span>{chartMode === 'students' ? '100%' : '6h'}</span>
            <span>{chartMode === 'students' ? '66%' : '4h'}</span>
            <span>{chartMode === 'students' ? '33%' : '2h'}</span>
            <span>0</span>
          </div>

          <div className="grid flex-1 grid-cols-7 items-end gap-2 sm:gap-3">
            {barItems.map((bar, idx) => {
              const isHovered = hoveredBarIdx === idx;
              return (
                <div
                  key={bar.label}
                  className="relative flex flex-col items-center gap-2"
                  onMouseEnter={() => setHoveredBarIdx(idx)}
                  onMouseLeave={() => setHoveredBarIdx(null)}
                >
                  {isHovered && (
                    <div className="pointer-events-none absolute -top-11 z-10 whitespace-nowrap rounded-xl bg-indigo-950 px-2.5 py-1 text-[11px] font-bold text-white shadow-lg">
                      {bar.label}: {bar.unit}
                    </div>
                  )}

                  <div className="flex h-36 w-full items-end justify-center">
                    <motion.div
                      initial={{ scaleY: 0.15, opacity: 0.5 }}
                      animate={{ scaleY: 1, opacity: 1 }}
                      transition={{ duration: 0.5, delay: idx * 0.05, ease: [0.22, 1, 0.36, 1] }}
                      style={{
                        height: `${bar.pct}%`,
                        backgroundColor: bar.color,
                        transformOrigin: 'bottom',
                      }}
                      className="clay-bar-pill w-5 transition-transform hover:scale-x-110 sm:w-7"
                      title={`${bar.label}: ${bar.unit} (${bar.detail})`}
                    />
                  </div>
                  <span className="truncate text-[11px] font-bold text-slate-600">
                    {bar.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Accessible tabular fallback per Modern Web Guidance */}
        <table className="visually-hidden">
          <caption>
            {chartMode === 'students'
              ? 'Student progress percentages'
              : 'Weekly study hours'}
          </caption>
          <thead>
            <tr>
              <th scope="col">Label</th>
              <th scope="col">Value</th>
              <th scope="col">Detail</th>
            </tr>
          </thead>
          <tbody>
            {barItems.map((bar) => (
              <tr key={bar.label}>
                <td>{bar.label}</td>
                <td>{bar.unit}</td>
                <td>{bar.detail}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* Right Card: 3D Pastel Donut / Pie Chart for Student Levels */}
      <section
        aria-labelledby="pie-chart-heading"
        className="clay-card min-w-0 p-5 sm:p-6 lg:col-span-5"
      >
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 id="pie-chart-heading" className="text-base font-extrabold text-indigo-950">
              Student Levels
            </h3>
            <p className="text-xs text-slate-500">Cohort mastery distribution</p>
          </div>
          <span className="rounded-full bg-violet-100 px-2.5 py-1 text-xs font-bold text-violet-800">
            {students.length} Learners
          </span>
        </div>

        <div className="flex flex-col items-center gap-6 sm:flex-row">
          {/* 3D Donut Ring */}
          <div className="relative flex h-36 w-36 shrink-0 items-center justify-center">
            <motion.div
              initial={{ rotate: -25, scale: 0.9, opacity: 0.7 }}
              animate={{ rotate: 0, scale: 1, opacity: 1 }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              className="h-full w-full rounded-full"
              style={{
                background: conicGradient,
                boxShadow:
                  'inset 0 4px 10px rgba(255,255,255,0.6), 0 14px 26px rgba(109, 40, 217, 0.16)',
              }}
              aria-hidden="true"
            />
            {/* Inner Clay Cutout */}
            <div
              className="absolute flex h-20 w-20 flex-col items-center justify-center rounded-full bg-[#fdf9f6]"
              style={{
                boxShadow:
                  'inset 0 4px 10px rgba(109, 40, 217, 0.14), 0 2px 6px rgba(255,255,255,0.9)',
              }}
            >
              <span className="text-lg font-black text-indigo-950">
                {hoveredSlice ? `${hoveredSlice.pct}%` : `${avgClassProgress}%`}
              </span>
              <span className="text-[10px] font-bold uppercase tracking-wide text-slate-500">
                {hoveredSlice ? hoveredSlice.key : 'Avg Mastery'}
              </span>
            </div>
          </div>

          {/* Interactive Legend with Exact Percentages */}
          <ul className="w-full space-y-2.5 text-xs" role="list">
            {levelSlices.map((slice) => (
              <li
                key={slice.key}
                onMouseEnter={() => setHoveredSlice(slice)}
                onMouseLeave={() => setHoveredSlice(null)}
                className="flex items-center justify-between gap-2 rounded-xl px-2 py-1 transition-colors hover:bg-violet-50"
              >
                <span className="flex items-center gap-2 font-semibold text-indigo-950">
                  <span
                    aria-hidden="true"
                    className="h-3 w-3 rounded-full shadow-sm"
                    style={{ backgroundColor: slice.color }}
                  />
                  <span>{slice.key}</span>
                </span>
                <span className="whitespace-nowrap font-mono font-bold text-slate-600">
                  {slice.pct}% <span className="text-[10px] text-slate-400">({slice.count})</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
