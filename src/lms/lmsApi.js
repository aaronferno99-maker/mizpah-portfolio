import { createClient } from '@supabase/supabase-js';
import { SUPABASE_ANON_KEY, SUPABASE_URL } from '../supabaseConfig';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: { detectSessionInUrl: false },
});

const PROFILE_FIELDS = 'id, role, status, full_name, email, phone, district, gender, created_at';

export const HUMAN_CHECK_FAILED =
  'The human check did not finish. Please wait a few seconds and try again, or use another network.';

const SIGN_UP_ERRORS = {
  email_exists: 'This email already has an account. Please sign in instead.',
  weak_password: 'Please choose a stronger password.',
  invalid: 'Please check your details and try again.',
  busy: 'Too many people are signing up right now. Please try again in an hour.',
  human_check: HUMAN_CHECK_FAILED,
};

export const BLANK_PROGRESS = {
  level: 'Beginner',
  levelNumber: 2,
  progress: 0,
  avgScore: 0,
  hoursStudied: 0,
  streakDays: 0,
  completedIds: [],
  subjectScores: {},
  quizResults: {},
};

function toUser(profile) {
  const isProfessor = profile.role === 'professor';
  const name = profile.full_name || (isProfessor ? 'Mizpah R' : profile.email);
  const base = {
    id: profile.id,
    role: isProfessor ? 'instructor' : 'student',
    name,
    firstName: name.split(' ')[0],
    email: profile.email,
  };
  return isProfessor ? base : { ...BLANK_PROGRESS, ...base, needsGender: !profile.gender };
}

async function loadOwnProfile(userId) {
  const { data, error } = await supabase
    .from('profiles')
    .select(PROFILE_FIELDS)
    .eq('id', userId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function signUpStudent({ name, phone, district, gender, email, password, captchaToken }) {
  const { error } = await supabase.functions.invoke('student-signup', {
    body: { name, phone, district, gender, email, password, captchaToken },
  });
  if (!error) return;
  let code;
  try {
    code = (await error.context.json()).code;
  } catch {
    // No readable response, such as when the device is offline
  }
  throw new Error(SIGN_UP_ERRORS[code] || 'Sign-up did not go through. Please try again.');
}

export async function saveOwnGender(value) {
  const { error } = await supabase.rpc('set_my_gender', { value });
  if (error) throw error;
}

// Returns { user } when the account may enter the portal, otherwise { message, pending }.
export async function signIn({ email, password, role, captchaToken }) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
    options: { captchaToken },
  });
  if (error?.code === 'captcha_failed') return { message: HUMAN_CHECK_FAILED };
  if (error) {
    return {
      message:
        error.code === 'invalid_credentials'
          ? 'The email or password is incorrect.'
          : 'Sign-in did not go through. Please try again.',
    };
  }
  let profile;
  try {
    profile = await loadOwnProfile(data.user.id);
  } catch {
    await signOut();
    return { message: 'Sign-in did not go through. Please try again.' };
  }
  const expectedRole = role === 'instructor' ? 'professor' : 'student';
  if (profile?.role === expectedRole && profile.status === 'approved') {
    if (expectedRole === 'professor') {
      let step;
      try {
        step = await twoStepNeeded();
      } catch {
        await signOut();
        return { message: 'Sign-in did not go through. Please try again.' };
      }
      if (step) return step;
    }
    return { user: toUser(profile) };
  }
  await signOut();
  if (profile?.role !== expectedRole) {
    return {
      message:
        role === 'instructor'
          ? 'This is not a professor account. Please use the Student Portal.'
          : 'This is not a student account. Please use the Professor Portal.',
    };
  }
  if (profile.status === 'declined') {
    return { message: 'This account was not approved. Please contact Professor Mizpah R.' };
  }
  return {
    pending: true,
    message: 'Your account is waiting for approval by Professor Mizpah R. Please try again later.',
  };
}

// "Remember this device": a random key from the database, kept in this browser for 30 days. It
// survives signing out, so the 6-digit code is only asked again on a new device or after 30 days.
const DEVICE_KEY = 'mizpah_trusted_device_v1';

function readDeviceKey() {
  try {
    return window.localStorage.getItem(DEVICE_KEY);
  } catch {
    return null;
  }
}

function writeDeviceKey(key) {
  try {
    if (key) window.localStorage.setItem(DEVICE_KEY, key);
    else window.localStorage.removeItem(DEVICE_KEY);
  } catch {
    // Private browsing without storage: the code is simply asked each time
  }
}

// True when this browser is remembered, which lets this session in without the code
async function checkRememberedDevice() {
  const key = readDeviceKey();
  if (!key) return false;
  const { data, error } = await supabase.rpc('use_remembered_device', { device_key: key });
  if (error) return false;
  if (!data) writeDeviceKey(null);
  return Boolean(data);
}

async function rememberThisDevice(remember) {
  const oldKey = readDeviceKey();
  if (!remember) {
    if (oldKey) await supabase.rpc('forget_this_device', { device_key: oldKey });
    writeDeviceKey(null);
    return;
  }
  const label = `${navigator.platform || 'Device'} ${new Date().toISOString().slice(0, 10)}`;
  const { data, error } = await supabase.rpc('remember_this_device', { label });
  if (error || !data) return;
  if (oldKey) await supabase.rpc('forget_this_device', { device_key: oldKey });
  writeDeviceKey(data);
}

async function currentLevel() {
  const { data, error } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (error) throw error;
  return data.currentLevel;
}

// The professor account needs a 6-digit code from an authenticator app after the password, unless
// this browser was remembered. Returns null when this session may go on, otherwise the step to show.
async function twoStepNeeded() {
  if ((await currentLevel()) === 'aal2' || (await checkRememberedDevice())) return null;
  return codeStep();
}

async function codeStep() {
  const { data, error } = await supabase.auth.mfa.listFactors();
  if (error) throw error;
  // Each linked phone or tablet has its own factor; a code from any of them is accepted
  const factorIds = (data.totp || []).filter((f) => f.status === 'verified').map((f) => f.id);
  return factorIds.length ? { twoStep: 'verify', factorIds } : { twoStep: 'enroll' };
}

// Starts linking an authenticator app. Returns the QR code picture and the key to type by hand.
export async function startTwoStepSetup() {
  const { data: existing } = await supabase.auth.mfa.listFactors();
  for (const factor of existing?.all || []) {
    if (factor.factor_type === 'totp' && factor.status !== 'verified') {
      await supabase.auth.mfa.unenroll({ factorId: factor.id });
    }
  }
  const { data, error } = await supabase.auth.mfa.enroll({
    factorType: 'totp',
    friendlyName: `Authenticator ${new Date().toISOString().slice(0, 16)} ${crypto.randomUUID().slice(0, 4)}`,
    issuer: 'mizpah360.in',
  });
  if (error) throw new Error('Two-step setup could not start. Please try again.');
  return { factorId: data.id, qrCode: data.totp.qr_code, secret: data.totp.secret };
}

// The step to show before linking another device: a session let in by a remembered device must
// pass the code once first, because linking a new app needs a session that passed it.
export async function addDeviceStep() {
  return (await currentLevel()) === 'aal2' ? null : codeStep();
}

// Checks a 6-digit code against one factor or any of several. Returns { user } or { message }.
// `remember` true or false keeps or forgets this browser; leave it out to change nothing.
export async function finishTwoStep(factorIds, code, remember) {
  let error;
  for (const factorId of [].concat(factorIds)) {
    ({ error } = await supabase.auth.mfa.challengeAndVerify({ factorId, code }));
    if (!error || error.status === 429) break;
  }
  if (error) {
    return {
      message:
        error.code === 'mfa_verification_failed' || error.code === 'mfa_challenge_expired'
          ? 'That code is not right. Use the newest code in your authenticator app.'
          : error.status === 429
          ? 'Too many tries. Please wait a few minutes and try again.'
          : 'The code was not checked. Please try again.',
    };
  }
  if (remember !== undefined) {
    try {
      await rememberThisDevice(remember);
    } catch {
      // Signing in still worked; the code will just be asked again next time
    }
  }
  const { data } = await supabase.auth.getSession();
  const profile = await loadOwnProfile(data.session.user.id);
  return { user: toUser(profile) };
}

// Sets the professor's password with a single-use code, then signs in.
export async function setUpProfessor({ code, password, captchaToken }) {
  const { data, error } = await supabase.functions.invoke('professor-setup', {
    body: { code, password },
  });
  if (error) {
    const status = error.context?.status;
    if (status === 429) throw new Error('Too many tries. Please wait an hour and try again.');
    throw new Error(
      status === 403
        ? 'This link has expired or was already used. Please ask for a new one.'
        : 'The password was not saved. Please try again, or ask for a new link.'
    );
  }
  // Returns { user } or, the first time, { twoStep: 'enroll' } to link an authenticator app
  return signIn({ email: data.email, password, role: 'instructor', captchaToken });
}

export async function restoreUser() {
  const { data } = await supabase.auth.getSession();
  if (!data.session) return null;
  const profile = await loadOwnProfile(data.session.user.id);
  // A professor session that has not passed the authenticator code must sign in again
  if (
    profile?.role === 'professor' &&
    (await currentLevel()) !== 'aal2' &&
    !(await checkRememberedDevice())
  ) {
    await signOut();
    return null;
  }
  if (profile?.status === 'approved') return toUser(profile);
  await signOut();
  return null;
}

export async function signOut() {
  await supabase.auth.signOut({ scope: 'local' });
}

export async function listStudents() {
  const { data, error } = await supabase
    .from('profiles')
    .select(PROFILE_FIELDS)
    .eq('role', 'student')
    .in('status', ['pending', 'approved'])
    .order('created_at', { ascending: false });
  if (error) throw error;
  const toStudent = (p) => ({ ...toUser(p), phone: p.phone, district: p.district, gender: p.gender });
  return {
    approved: data.filter((p) => p.status === 'approved').map(toStudent),
    pending: data
      .filter((p) => p.status === 'pending')
      .map((p) => ({
        ...toStudent(p),
        requestedAt: new Date(p.created_at).toLocaleString('en-IN', {
          dateStyle: 'medium',
          timeStyle: 'short',
        }),
      })),
  };
}

export async function reviewStudent(studentId, decision) {
  const { error } = await supabase.rpc('review_student', { student_id: studentId, decision });
  if (error) throw error;
}

// Quiz progress for each student, kept in the database so it shows on every device.
// A student reads only their own row; the professor reads everyone's.
const PROGRESS_FIELDS = [
  'level',
  'levelNumber',
  'progress',
  'avgScore',
  'hoursStudied',
  'streakDays',
  'completedIds',
  'subjectScores',
  'quizResults',
];

export function pickProgress(student) {
  return Object.fromEntries(
    PROGRESS_FIELDS.filter((field) => student?.[field] !== undefined).map((field) => [
      field,
      student[field],
    ])
  );
}

export async function loadProgress() {
  const { data, error } = await supabase.from('student_progress').select('student_id, data');
  if (error) throw error;
  return Object.fromEntries(data.map((row) => [row.student_id, row.data]));
}

// Returns the progress as the database saved it.
export async function saveOwnProgress(studentId, student) {
  const { data, error } = await supabase
    .from('student_progress')
    .upsert({ student_id: studentId, data: pickProgress(student), updated_at: new Date().toISOString() })
    .select('data')
    .single();
  if (error) throw error;
  return data.data;
}

// The database works out the scores, so its numbers replace the ones in this browser. Subjects
// without a quiz yet keep the student's own diagnostic pre-test, which only they see.
export function withSavedProgress(student, saved) {
  return {
    ...student,
    ...saved,
    avgScore: saved.avgScore || student?.preTestBaseline?.pct || 0,
    subjectScores: { ...student?.preTestBaseline?.subjectScores, ...saved.subjectScores },
  };
}

// Paper 1 doubt tutor. Returns { answer, left } or { fallback: 'limit' | 'busy' | 'offline' }.
export async function askDoubtTutor({ question, history, notes }) {
  try {
    const { data, error } = await supabase.functions.invoke('doubt-tutor', {
      body: { question, history, notes },
    });
    if (error || !data) return { fallback: 'offline' };
    return data;
  } catch {
    return { fallback: 'offline' };
  }
}
