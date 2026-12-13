import { createClient } from '@supabase/supabase-js';
import { SUPABASE_ANON_KEY, SUPABASE_URL } from '../supabaseConfig';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: { detectSessionInUrl: false },
});

const PROFILE_FIELDS = 'id, role, status, full_name, email, phone, district, created_at';

const SIGN_UP_ERRORS = {
  email_exists: 'This email already has an account. Please sign in instead.',
  weak_password: 'Please choose a stronger password.',
  invalid: 'Please check your details and try again.',
  busy: 'Too many people are signing up right now. Please try again in an hour.',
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
  return isProfessor ? base : { ...BLANK_PROGRESS, ...base };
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

export async function signUpStudent({ name, phone, district, email, password }) {
  const { error } = await supabase.functions.invoke('student-signup', {
    body: { name, phone, district, email, password },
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

// Returns { user } when the account may enter the portal, otherwise { message, pending }.
export async function signIn({ email, password, role }) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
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

async function currentLevel() {
  const { data, error } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (error) throw error;
  return data.currentLevel;
}

// The professor account always needs a 6-digit code from an authenticator app after the password.
// Returns null when this session already passed it, otherwise the step to show.
async function twoStepNeeded() {
  if ((await currentLevel()) === 'aal2') return null;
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

// Checks a 6-digit code against one factor or any of several. Returns { user } or { message }.
export async function finishTwoStep(factorIds, code) {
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
  const { data } = await supabase.auth.getSession();
  const profile = await loadOwnProfile(data.session.user.id);
  return { user: toUser(profile) };
}

// Sets the professor's password with a single-use code, then signs in.
export async function setUpProfessor({ code, password }) {
  const { data, error } = await supabase.functions.invoke('professor-setup', {
    body: { code, password },
  });
  if (error) {
    const expired = error.context?.status === 403;
    throw new Error(
      expired
        ? 'This link has expired or was already used. Please ask for a new one.'
        : 'The password was not saved. Please try again, or ask for a new link.'
    );
  }
  // Returns { user } or, the first time, { twoStep: 'enroll' } to link an authenticator app
  return signIn({ email: data.email, password, role: 'instructor' });
}

export async function restoreUser() {
  const { data } = await supabase.auth.getSession();
  if (!data.session) return null;
  const profile = await loadOwnProfile(data.session.user.id);
  // A professor session that has not passed the authenticator code must sign in again
  if (profile?.role === 'professor' && (await currentLevel()) !== 'aal2') {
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
  const toStudent = (p) => ({ ...toUser(p), phone: p.phone, district: p.district });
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
