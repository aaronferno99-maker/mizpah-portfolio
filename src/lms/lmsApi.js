import { createClient } from '@supabase/supabase-js';

// The anon key is meant to be public. Access is controlled by the database's row-level security.
const SUPABASE_URL = 'https://bygqvbxgsjdnjxxzlscv.supabase.co';
const SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJ5Z3F2Ynhnc2pkbmp4eHpsc2N2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTcwODg2ODAsImV4cCI6MjExMjY2NDY4MH0.h2bQYEpdZf_03_zfxc4kc2-X-c4QlirvW-p3jPqDmxM';

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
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

// Sets the professor's password with a single-use code, then signs in. Returns the signed-in user.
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
  const result = await signIn({ email: data.email, password, role: 'instructor' });
  return result.user || null;
}

export async function restoreUser() {
  const { data } = await supabase.auth.getSession();
  if (!data.session) return null;
  const profile = await loadOwnProfile(data.session.user.id);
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
