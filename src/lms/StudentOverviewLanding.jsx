import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { buildAutoEntries, dateKey, kindInfo, mergeEntries, readSaved } from './timetableEntries';

const DAY_FORMAT = new Intl.DateTimeFormat('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });

function formatTime(t) {
  if (!t) return 'Any time';
  const [h, m] = t.split(':').map(Number);
  const d = new Date();
  d.setHours(h, m || 0, 0, 0);
  return d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }).toLowerCase();
}

export default function StudentOverviewLanding({
  isInstructor,
  currentStudent,
  contents = [],
  flashcards = [],
  timetable = [],
  onOpenTimetable,
}) {
  const today = dateKey(new Date());
  const todays = useMemo(() => {
    const auto = buildAutoEntries(contents, flashcards);
    const saved = readSaved(timetable, auto);
    return mergeEntries(auto, saved.manual, saved.overrides).filter((e) => !e.hidden && e.date === today);
  }, [contents, flashcards, timetable, today]);

  return (
    <motion.section
      aria-labelledby="overview-heading"
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: [0.2, 0, 0, 1] }}
      className="clay-card grid min-w-0 overflow-hidden lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]"
    >
      <div className="flex flex-col justify-between gap-8 p-6 sm:p-8">
        <div>
          <p className="font-mono text-xs text-[var(--lms-ink-3)]">{DAY_FORMAT.format(new Date())}</p>
          <h2 id="overview-heading" className="lms-title mt-3 max-w-[18ch] text-3xl leading-[1.15] sm:text-[40px]">
            {isInstructor ? 'Your students and what they are studying' : 'Prepare for UGC-NET and SET English with Mizpah R'}
          </h2>
          <p className="mt-3 max-w-[52ch] text-sm leading-relaxed text-[var(--lms-ink-2)]">
            {isInstructor
              ? 'Approve new students, check scores and full quiz access, and keep your folders in order. Publish quizzes, flashcards and material from the menu.'
              : 'Open any quiz, flipbook or video straight from today’s list or your timetable.'}
          </p>
        </div>

        <div className="flex flex-wrap items-end gap-x-8 gap-y-4">
          <figure className="flex items-center gap-3">
            <img
              src="./lms-avatar.jpg"
              alt="Mizpah R"
              width={56}
              height={56}
              className="h-14 w-14 rounded-xl object-cover"
            />
            <figcaption className="text-xs leading-snug text-[var(--lms-ink-3)]">
              <span className="block text-sm font-medium text-[var(--lms-ink)]">Mizpah R</span>
              Cleared UGC-NET four times, with JRF and 99.35 percentile
            </figcaption>
          </figure>

          {!isInstructor && (
            <dl className="flex gap-8">
              <div>
                <dt className="text-xs text-[var(--lms-ink-3)]">Level</dt>
                <dd className="lms-title text-2xl tabular-nums">
                  {currentStudent?.levelNumber || 2}
                  <span className="ms-1.5 font-sans text-sm text-[var(--lms-ink-2)]">{currentStudent?.level || 'Beginner'}</span>
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[var(--lms-ink-3)]">Study streak</dt>
                <dd className="lms-title text-2xl tabular-nums">
                  {currentStudent?.streakDays ?? 0}
                  <span className="ms-1.5 font-sans text-sm text-[var(--lms-ink-2)]">days</span>
                </dd>
              </div>
            </dl>
          )}
        </div>
      </div>

      {/* Today, set like the first page of an answer script: ruled lines and a red margin */}
      <div className="lms-script border-t border-[var(--lms-line)] p-6 sm:p-8 lg:border-t-0 lg:border-s">
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="text-sm font-semibold text-[var(--lms-ink)]">Today</h3>
          {onOpenTimetable && (
            <button
              type="button"
              onClick={onOpenTimetable}
              className="inline-flex items-center gap-1 text-sm text-[var(--lms-accent)] hover:underline cursor-pointer"
            >
              Timetable
              <ArrowRight className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            </button>
          )}
        </div>
        {todays.length === 0 ? (
          <p className="mt-6 text-sm text-[var(--lms-ink-3)]">Nothing scheduled for today yet.</p>
        ) : (
          <ol className="mt-4" role="list">
            {todays.slice(0, 5).map((e) => (
              <li key={e.key} className="grid grid-cols-[72px_minmax(0,1fr)] items-baseline gap-3 border-b border-[var(--lms-line)] py-3 last:border-b-0">
                <span className="font-mono text-xs tabular-nums text-[var(--lms-ink-3)]">{formatTime(e.time)}</span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium text-[var(--lms-ink)]">{e.title}</span>
                  <span className="text-xs text-[var(--lms-ink-3)]">
                    {[kindInfo(e.kind).label, e.detail, e.paper].filter(Boolean).join(' · ')}
                  </span>
                </span>
              </li>
            ))}
          </ol>
        )}
      </div>
    </motion.section>
  );
}
