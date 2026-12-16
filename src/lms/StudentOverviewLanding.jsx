import { motion } from 'framer-motion';
import { Award, Flame, Sparkles } from 'lucide-react';
import LmsTimetable from './LmsTimetable';

export default function StudentOverviewLanding({
  user,
  isInstructor,
  currentStudent,
  pendingCount,
  timetable,
  contents,
  flashcards = [],
  onUpdateTimetable,
  onOpenContent,
  onOpenFlashcard,
  onMarkTimetableSeen,
  onNavigateWeeklyTier,
}) {
  const hr = new Date().getHours();
  const greeting = hr < 12 ? 'Good Morning' : hr < 17 ? 'Good Afternoon' : 'Good Evening';

  return (
    <div className="space-y-6">
      {/* Motivational NET/SET English Hero Banner */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="clay-banner relative overflow-hidden p-5 sm:p-8"
      >
        <div className="flex flex-col items-center justify-between gap-6 lg:flex-row">
          <div className="flex flex-col items-center gap-5 text-center sm:flex-row sm:text-start">
            <div className="relative hidden shrink-0 sm:block">
              <img
                src="./lms-avatar.jpg"
                alt=""
                width={140}
                height={140}
                className="h-28 w-28 rounded-3xl object-cover shadow-xl sm:h-36 sm:w-36"
              />
              <motion.span
                aria-hidden="true"
                animate={{ y: [0, -6, 0], rotate: [0, 8, 0] }}
                transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
                className="absolute -right-2 -top-2 flex h-9 w-9 items-center justify-center rounded-full bg-white text-violet-700 shadow-md"
              >
                <Sparkles className="h-4 w-4" />
              </motion.span>
            </div>

            <div className="space-y-2.5 text-indigo-950">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/80 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-violet-900 shadow-sm">
                <Award className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
                <span>Mentored by Mizpah R • 4× UGC-NET (incl. JRF, 99.35%ile)</span>
              </div>

              <h2 className="text-xl font-extrabold tracking-tight sm:text-3xl">
                {greeting}, {user.firstName}! Crack UGC-NET &amp; SET English with Strategy{' '}
                <span aria-hidden="true">✨</span>
              </h2>

              <p className="hidden max-w-xl text-sm font-medium leading-relaxed text-indigo-950/85 sm:block">
                {isInstructor
                  ? 'Welcome to your Professor Command Hub. Manage your daily Timetable, approve student logins, control Full Quiz access, and publish quizzes & materials.'
                  : 'Follow your daily Study & Quiz Timetable below. Click any uploaded quiz, material, or video to jump straight to it.'}
              </p>

            </div>
          </div>

          {!isInstructor && (
          <div className="clay-card-butter hidden shrink-0 flex-col items-center justify-center p-4 text-center xl:flex w-40">
            <Flame className="h-8 w-8 text-amber-600" aria-hidden="true" />
            <p className="mt-1.5 text-lg font-black text-indigo-950">
              {isInstructor
                ? `${pendingCount} Pending`
                : `Level ${currentStudent?.levelNumber || 2}`}
            </p>
            <p className="text-[11px] font-bold text-amber-900">
              {isInstructor
                ? 'Student Approvals'
                : `${currentStudent?.streakDays ?? 0}-Day Study Streak`}
            </p>
          </div>
          )}
        </div>
      </motion.section>

      <LmsTimetable
        timetable={timetable}
        contents={contents}
        flashcards={flashcards}
        isInstructor={isInstructor}
        currentStudent={currentStudent}
        onUpdateTimetable={onUpdateTimetable}
        onOpenContent={onOpenContent}
        onOpenFlashcard={onOpenFlashcard}
        onMarkTimetableSeen={onMarkTimetableSeen}
        onNavigateWeeklyTier={onNavigateWeeklyTier}
      />

    </div>
  );
}
