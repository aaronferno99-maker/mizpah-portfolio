import { useRef, useState } from 'react';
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
import { signIn, signOut, signUpStudent } from './lmsApi';
import HumanCheck from './HumanCheck';
import TwoStepCheck from '../components/TwoStepCheck';
import ForgotPassword from './ForgotPassword';
import { TAMIL_NADU_DISTRICTS } from '../data/districts';
import { GENDERS } from '../data/genders';

export default function LmsLogin({
  onLogin,
  onBackToPortfolio,
  notice,
  startWithForgot = false,
}) {
  const [role, setRole] = useState('instructor');
  const [studentMode, setStudentMode] = useState('signin'); // 'signin' | 'register'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [studentName, setStudentName] = useState('');
  const [phone, setPhone] = useState('');
  const [district, setDistrict] = useState('');
  const [gender, setGender] = useState('');
  const [forgot, setForgot] = useState(startWithForgot);
  const [showPassword, setShowPassword] = useState(false);
  const [statusMsg, setStatusMsg] = useState(notice ? { type: 'success', text: notice } : null);
  const [twoStep, setTwoStep] = useState(null);
  const [busy, setBusy] = useState(false);
  const humanCheck = useRef(null);

  const isSignUp = role === 'student' && studentMode === 'register';

  const handleSelectRole = (nextRole) => {
    setRole(nextRole);
    setStudentMode('signin');
    setForgot(false);
    setStatusMsg(null);
    setPassword('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (busy) return;
    setStatusMsg(null);
    setBusy(true);
    try {
      const captchaToken = await humanCheck.current.pass();
      if (isSignUp) {
        await signUpStudent({ name: studentName, phone, district, gender, email, password, captchaToken });
        setStudentMode('signin');
        setPassword('');
        setStatusMsg({
          type: 'pending',
          text: 'Thank you for signing up. You can sign in once Professor Mizpah R approves your account.',
        });
        return;
      }
      const result = await signIn({ email: email.trim(), password, role, captchaToken });
      if (result.user) {
        onLogin(result.user);
        return;
      }
      if (result.twoStep) {
        setPassword('');
        setTwoStep(result);
        return;
      }
      setStatusMsg({ type: result.pending ? 'pending' : 'error', text: result.message });
    } catch (error) {
      setStatusMsg({ type: 'error', text: error.message });
    } finally {
      setBusy(false);
    }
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
                New Students
              </p>
              <p className="mt-1 text-xs font-medium text-slate-700">
                Sign up with your details. Professor Mizpah R reviews each request before you can
                sign in.
              </p>
            </div>
          </div>

          {/* Right Sign-In / Student Request Form */}
          <div className="flex flex-col justify-center p-4 sm:p-6 lg:col-span-7">
            <div className="mb-5">
              <h2 className="text-2xl font-extrabold text-indigo-950">
                {forgot ? 'Forgot Password' : isSignUp ? 'Student Sign Up' : 'Sign in to LMS'}
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                {forgot
                  ? 'Type your email and we will send you a link to choose a new password.'
                  : isSignUp
                  ? 'Create your account. Professor Mizpah R approves each new student.'
                  : 'Choose Professor Portal or Student Portal below.'}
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
                    setForgot(false);
                    setStatusMsg(null);
                  }}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-bold cursor-pointer ${
                    studentMode === 'signin'
                      ? 'bg-violet-700 text-white'
                      : 'bg-violet-100 text-violet-900'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStudentMode('register');
                    setForgot(false);
                    setEmail('');
                    setPassword('');
                    setStudentName('');
                    setPhone('');
                    setDistrict('');
                    setGender('');
                    setStatusMsg(null);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold cursor-pointer ${
                    studentMode === 'register'
                      ? 'bg-violet-700 text-white'
                      : 'bg-violet-100 text-violet-900'
                  }`}
                >
                  <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                  Sign Up
                </button>
              </div>
            )}

            {twoStep ? (
              <div className="text-indigo-950">
                <TwoStepCheck
                  step={twoStep}
                  onDone={onLogin}
                  onCancel={() => {
                    signOut();
                    setTwoStep(null);
                  }}
                  inputClassName="clay-input text-center font-mono text-lg tracking-[0.3em]"
                  buttonClassName="clay-pill-purple min-h-12 w-full px-6 py-3 text-sm font-extrabold cursor-pointer"
                  mutedStyle={{ color: '#475569' }}
                />
              </div>
            ) : forgot ? (
              <ForgotPassword initialEmail={email} onBack={() => setForgot(false)} />
            ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {isSignUp && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="lms-student-name"
                      className="mb-1.5 block text-sm font-bold text-indigo-950"
                    >
                      Full Name <span aria-hidden="true">*</span>
                    </label>
                    <input
                      id="lms-student-name"
                      name="name"
                      type="text"
                      autoComplete="name"
                      value={studentName}
                      onChange={(e) => setStudentName(e.target.value)}
                      placeholder="e.g., Priya Dharshini"
                      required
                      enterKeyHint="next"
                      className="clay-input"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="lms-student-phone"
                      className="mb-1.5 block text-sm font-bold text-indigo-950"
                    >
                      Phone Number <span aria-hidden="true">*</span>
                    </label>
                    <input
                      id="lms-student-phone"
                      name="phone"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      pattern="(\+91[ \-]?|0)?[6-9][0-9]{4}[ \-]?[0-9]{5}"
                      title="Enter a 10-digit Indian mobile number"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="10-digit mobile number"
                      required
                      enterKeyHint="next"
                      className="clay-input"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="lms-student-district"
                      className="mb-1.5 block text-sm font-bold text-indigo-950"
                    >
                      District <span aria-hidden="true">*</span>
                    </label>
                    <input
                      id="lms-student-district"
                      name="district"
                      type="text"
                      list="lms-district-options"
                      autoComplete="off"
                      value={district}
                      onChange={(e) => setDistrict(e.target.value)}
                      placeholder="e.g., Kanniyakumari"
                      required
                      enterKeyHint="next"
                      className="clay-input"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="lms-student-gender"
                      className="mb-1.5 block text-sm font-bold text-indigo-950"
                    >
                      Gender <span aria-hidden="true">*</span>
                    </label>
                    <select
                      id="lms-student-gender"
                      name="gender"
                      autoComplete="sex"
                      value={gender}
                      onChange={(e) => setGender(e.target.value)}
                      required
                      className="clay-input"
                    >
                      <option value="" disabled>
                        Choose one
                      </option>
                      {GENDERS.map((g) => (
                        <option key={g.value} value={g.value}>
                          {g.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <datalist id="lms-district-options">
                    {TAMIL_NADU_DISTRICTS.map((name) => (
                      <option key={name} value={name} />
                    ))}
                  </datalist>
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
                    placeholder="you@example.com"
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
                    minLength={isSignUp ? 8 : undefined}
                    maxLength={72}
                    autoComplete={isSignUp ? 'new-password' : 'current-password'}
                    enterKeyHint="done"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={isSignUp ? 'At least 8 characters' : 'Your password'}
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

              {!isSignUp && (
                <button
                  type="button"
                  onClick={() => {
                    setForgot(true);
                    setStatusMsg(null);
                    setPassword('');
                  }}
                  className="-mt-2 inline-flex min-h-11 items-center text-sm font-bold text-violet-700 hover:underline cursor-pointer"
                >
                  Forgot password?
                </button>
              )}

              {isSignUp && (
                <p className="text-xs text-slate-600">
                  Your details are used only for your LMS account and are visible only to
                  Professor Mizpah R.
                </p>
              )}

              {statusMsg && (
                <div
                  role="alert"
                  className={`flex items-start gap-2 rounded-2xl px-4 py-3 text-xs font-semibold ${
                    statusMsg.type === 'pending'
                      ? 'bg-amber-50 text-amber-900 border border-amber-200'
                      : statusMsg.type === 'success'
                      ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                      : 'bg-red-50 text-red-700 border border-red-200'
                  }`}
                >
                  {statusMsg.type === 'pending' && (
                    <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
                  )}
                  <span>{statusMsg.text}</span>
                </div>
              )}

              <div className="text-indigo-950">
                <HumanCheck ref={humanCheck} />
              </div>

              <button
                type="submit"
                disabled={busy}
                className="clay-pill-purple flex min-h-12 w-full items-center justify-center gap-2 px-6 py-3 text-sm font-extrabold cursor-pointer transition-transform hover:scale-[1.01]"
              >
                <span>
                  {busy
                    ? 'Please wait…'
                    : role === 'instructor'
                    ? 'Sign In to Professor Portal (Mizpah R)'
                    : studentMode === 'register'
                    ? 'Create Student Account'
                    : 'Sign In to Student Portal'}
                </span>
              </button>
            </form>
            )}

          </div>
        </motion.div>
      </div>
    </div>
  );
}
