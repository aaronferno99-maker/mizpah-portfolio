import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  BookOpen,
  Clock,
  Eye,
  EyeOff,
  GraduationCap,
  Lock,
  Mail,
  Sparkles,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { INITIAL_LMS_DATA } from './lmsData';

export default function LmsLogin({
  approvedStudents,
  pendingStudents,
  onLogin,
  onRequestStudentAccess,
  onBackToPortfolio,
}) {
  const [role, setRole] = useState('instructor');
  const [studentMode, setStudentMode] = useState('signin'); // 'signin' | 'register'
  const [email, setEmail] = useState('mizpahrobin@gmail.com');
  const [password, setPassword] = useState('');
  const [studentName, setStudentName] = useState('');
  const [targetPaper, setTargetPaper] = useState('Paper 1 & Paper 2');
  const [showPassword, setShowPassword] = useState(false);
  const [statusMsg, setStatusMsg] = useState(null);

  const handleSelectRole = (nextRole) => {
    setRole(nextRole);
    setStatusMsg(null);
    if (nextRole === 'instructor') {
      setEmail('mizpahrobin@gmail.com');
      setPassword('');
      setStudentName('');
    } else {
      setStudentMode('signin');
      const firstApproved = approvedStudents[0] || INITIAL_LMS_DATA.users.students[0];
      setEmail(firstApproved.email);
      setPassword('');
      setStudentName(firstApproved.name);
    }
  };

  const handleDemoStudent = (stu) => {
    setRole('student');
    setStudentMode('signin');
    setEmail(stu.email);
    setPassword('');
    setStudentName(stu.name);
    setStatusMsg(null);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    setStatusMsg(null);

    const form = event.currentTarget;
    if (!form.checkValidity()) {
      const firstInvalid = form.querySelector(':invalid');
      if (firstInvalid) firstInvalid.focus();
      setStatusMsg({
        type: 'error',
        text: 'Please enter a valid email and password (at least 6 characters).',
      });
      return;
    }

    if (role === 'instructor') {
      onLogin({
        ...INITIAL_LMS_DATA.users.instructor,
        email: email.trim(),
      });
      return;
    }

    const cleanEmail = email.trim().toLowerCase();

    if (studentMode === 'register') {
      const alreadyApproved = approvedStudents.find(
        (s) => s.email.toLowerCase() === cleanEmail
      );
      if (alreadyApproved) {
        onLogin(alreadyApproved);
        return;
      }
      const alreadyPending = pendingStudents.find(
        (s) => s.email.toLowerCase() === cleanEmail
      );
      if (alreadyPending) {
        setStatusMsg({
          type: 'pending',
          text: `${alreadyPending.name}, your login request is awaiting Professor Mizpah R's approval in the Professor Portal.`,
        });
        return;
      }
      onRequestStudentAccess({
        name:
          studentName.trim() ||
          cleanEmail
            .split('@')[0]
            .replace(/[._-]+/g, ' ')
            .replace(/\b\w/g, (c) => c.toUpperCase()),
        email: email.trim(),
        targetPaper,
      });
      setStatusMsg({
        type: 'pending',
        text: 'Access request submitted! Switch to Professor Portal (Mizpah R) to approve this student login.',
      });
      return;
    }

    const approved = approvedStudents.find((s) => s.email.toLowerCase() === cleanEmail);
    if (approved) {
      onLogin(approved);
      return;
    }

    const pending = pendingStudents.find((s) => s.email.toLowerCase() === cleanEmail);
    if (pending) {
      setStatusMsg({
        type: 'pending',
        text: `Login pending approval for ${pending.name}. Professor Mizpah R must accept your access in the Professor Portal first.`,
      });
      return;
    }

    setStatusMsg({
      type: 'error',
      text: 'Student account not found or not yet approved. Use "Request Student Access" below or pick an approved demo student.',
    });
  };

  return (
    <div className="lms-canvas flex min-h-dvh flex-col justify-center px-4 py-8 sm:px-6">
      <div className="mx-auto w-full max-w-5xl">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={onBackToPortfolio}
            className="clay-card inline-flex min-h-11 items-center gap-2 rounded-full! px-4 py-2 text-sm font-bold text-indigo-950 cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4 text-violet-600" aria-hidden="true" />
            <span>Back to Portfolio</span>
          </button>

          <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-100 px-3.5 py-1.5 text-xs font-bold text-violet-800">
            <Sparkles className="h-3.5 w-3.5 text-violet-600" aria-hidden="true" />
            UGC-NET Paper 1 &amp; Paper 2 LMS Portal
          </span>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="clay-shell grid overflow-hidden p-4 sm:p-6 lg:grid-cols-12 lg:gap-8"
        >
          {/* Left Lavender Clay Showcase */}
          <div className="clay-sidebar flex flex-col justify-between p-6 sm:p-8 lg:col-span-5">
            <div>
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/25 shadow-inner">
                  <BookOpen className="h-6 w-6 text-white" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-purple-100">
                    Learning Studio
                  </p>
                  <p className="text-lg font-extrabold text-white">LiteraryHub LMS</p>
                </div>
              </div>

              <div className="mt-6 overflow-hidden rounded-3xl bg-white/15 p-3 shadow-inner">
                <img
                  src="./lms-avatar.jpg"
                  alt="3D illustration of Professor Mizpah R holding a book"
                  width={600}
                  height={600}
                  className="mx-auto aspect-square w-48 rounded-2xl object-cover shadow-lg sm:w-52"
                />
              </div>

              <h1 className="mt-6 text-2xl font-extrabold leading-tight text-white">
                {role === 'instructor' ? (
                  <>
                    Professor Portal
                    <span className="mt-0.5 block text-lg font-bold text-purple-100">
                      Mizpah R
                    </span>
                  </>
                ) : (
                  <>
                    Student Portal
                    <span className="mt-0.5 block text-lg font-bold text-purple-100">
                      Paper 1 &amp; Paper 2 Exam Prep
                    </span>
                  </>
                )}
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-purple-100">
                {role === 'instructor'
                  ? 'Approve student logins, upload Excel/Word tests, set quiz timers & release schedules, and publish interactive flipbooks & PPTs.'
                  : 'Access Paper 1 & Paper 2 tests, keyword flashcards, interactive PDF flipbooks, motion+sound PPTs, and weak-subject study plans.'}
              </p>
            </div>

            <div className="clay-card-peach mt-6 p-4 text-indigo-950">
              <p className="text-xs font-extrabold uppercase tracking-wider text-rose-700">
                {pendingStudents.length} Pending Student Approval
                {pendingStudents.length === 1 ? '' : 's'}
              </p>
              <p className="mt-1 text-xs font-medium text-slate-700">
                Professor Mizpah R reviews and accepts new student login requests directly inside
                the Professor Portal.
              </p>
            </div>
          </div>

          {/* Right Sign-In / Student Request Form */}
          <div className="flex flex-col justify-center p-4 sm:p-6 lg:col-span-7">
            <div className="mb-5">
              <h2 className="text-2xl font-extrabold text-indigo-950">Sign in to LMS</h2>
              <p className="mt-1 text-sm text-slate-600">
                Choose Professor Portal (myself) or Student Portal below.
              </p>
            </div>

            {/* Role Toggle Pills */}
            <div
              role="group"
              aria-label="Portal role selection"
              className="mb-5 grid grid-cols-2 gap-2.5 rounded-2xl bg-violet-100/80 p-1.5"
            >
              <button
                type="button"
                onClick={() => handleSelectRole('instructor')}
                aria-pressed={role === 'instructor'}
                className={`flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-bold transition-all cursor-pointer ${
                  role === 'instructor'
                    ? 'clay-pill-purple text-white'
                    : 'text-indigo-900 hover:bg-white/60'
                }`}
              >
                <UserCheck className="h-4 w-4" aria-hidden="true" />
                <span>Professor Portal</span>
              </button>

              <button
                type="button"
                onClick={() => handleSelectRole('student')}
                aria-pressed={role === 'student'}
                className={`flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-bold transition-all cursor-pointer ${
                  role === 'student'
                    ? 'clay-pill-purple text-white'
                    : 'text-indigo-900 hover:bg-white/60'
                }`}
              >
                <GraduationCap className="h-4 w-4" aria-hidden="true" />
                <span>Student Portal</span>
              </button>
            </div>

            {role === 'student' && (
              <div className="mb-4 flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setStudentMode('signin');
                    setStatusMsg(null);
                  }}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-bold cursor-pointer ${
                    studentMode === 'signin'
                      ? 'bg-violet-700 text-white'
                      : 'bg-violet-100 text-violet-900'
                  }`}
                >
                  Approved Student Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStudentMode('register');
                    setEmail('');
                    setPassword('');
                    setStudentName('');
                    setStatusMsg(null);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold cursor-pointer ${
                    studentMode === 'register'
                      ? 'bg-violet-700 text-white'
                      : 'bg-violet-100 text-violet-900'
                  }`}
                >
                  <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                  Request Student Access
                </button>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {role === 'student' && studentMode === 'register' && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="lms-student-name"
                      className="mb-1.5 block text-sm font-bold text-indigo-950"
                    >
                      Student Full Name <span aria-hidden="true">*</span>
                    </label>
                    <input
                      id="lms-student-name"
                      name="fullname"
                      type="text"
                      required
                      autoComplete="name"
                      enterKeyHint="next"
                      value={studentName}
                      onChange={(e) => setStudentName(e.target.value)}
                      placeholder="e.g., Priya Dharshini"
                      className="clay-input"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="lms-target-paper"
                      className="mb-1.5 block text-sm font-bold text-indigo-950"
                    >
                      Target Paper
                    </label>
                    <select
                      id="lms-target-paper"
                      value={targetPaper}
                      onChange={(e) => setTargetPaper(e.target.value)}
                      className="clay-input"
                    >
                      <option value="Paper 1 & Paper 2">Paper 1 &amp; Paper 2</option>
                      <option value="Paper 1">Paper 1 Only</option>
                      <option value="Paper 2">Paper 2 (English)</option>
                    </select>
                  </div>
                </div>
              )}

              <div>
                <label htmlFor="lms-email" className="mb-1.5 block text-sm font-bold text-indigo-950">
                  Email Address <span aria-hidden="true">*</span>
                </label>
                <div className="relative">
                  <Mail
                    className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-violet-500"
                    aria-hidden="true"
                  />
                  <input
                    id="lms-email"
                    name="email"
                    type="email"
                    required
                    autoComplete="username"
                    spellCheck={false}
                    enterKeyHint="next"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@msuniv.ac.in"
                    className="clay-input ps-10!"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="lms-password"
                  className="mb-1.5 block text-sm font-bold text-indigo-950"
                >
                  Password <span aria-hidden="true">*</span>
                </label>
                <div className="relative">
                  <Lock
                    className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-violet-500"
                    aria-hidden="true"
                  />
                  <input
                    id="lms-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    autoComplete={studentMode === 'register' ? 'new-password' : 'current-password'}
                    enterKeyHint="done"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className="clay-input ps-10! pe-12!"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-pressed={showPassword}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute end-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-xl text-violet-700 hover:bg-violet-100 cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              {statusMsg && (
                <div
                  role="alert"
                  className={`flex items-start gap-2 rounded-2xl px-4 py-3 text-xs font-semibold ${
                    statusMsg.type === 'pending'
                      ? 'bg-amber-50 text-amber-900 border border-amber-200'
                      : 'bg-red-50 text-red-700 border border-red-200'
                  }`}
                >
                  {statusMsg.type === 'pending' && (
                    <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
                  )}
                  <span>{statusMsg.text}</span>
                </div>
              )}

              <button
                type="submit"
                className="clay-pill-purple flex min-h-12 w-full items-center justify-center gap-2 px-6 py-3 text-sm font-extrabold cursor-pointer transition-transform hover:scale-[1.01]"
              >
                <span>
                  {role === 'instructor'
                    ? 'Sign In to Professor Portal (Mizpah R)'
                    : studentMode === 'register'
                    ? 'Submit Student Access Request'
                    : 'Sign In to Student Portal'}
                </span>
              </button>
            </form>

            {/* Quick Demo Account Chips */}
            <div className="mt-5 rounded-2xl bg-violet-50/90 p-4 border border-violet-100">
              <p className="text-xs font-bold uppercase tracking-wider text-violet-800">
                Quick Demo Accounts
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => handleSelectRole('instructor')}
                  className="rounded-full bg-white px-3 py-1.5 text-xs font-bold text-violet-900 shadow-sm hover:bg-violet-100 cursor-pointer"
                >
                  Professor: Mizpah R
                </button>
                {approvedStudents.slice(0, 3).map((stu) => (
                  <button
                    key={stu.id}
                    type="button"
                    onClick={() => handleDemoStudent(stu)}
                    className="rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-indigo-950 shadow-sm hover:bg-violet-100 cursor-pointer"
                  >
                    Student: {stu.name} ({stu.level})
                  </button>
                ))}
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
