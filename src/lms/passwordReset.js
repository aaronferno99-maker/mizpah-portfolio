import { createClient } from '@supabase/supabase-js';
import { SUPABASE_ANON_KEY, SUPABASE_URL } from '../supabaseConfig';
import { HUMAN_CHECK_FAILED, signOut, supabase } from './lmsApi';

// Emails a link that opens the LMS page with a one-time key in the address. The answer is the same
// whether or not the email has an account, so nobody can use this to find out who is registered.
export async function sendPasswordReset(email, captchaToken) {
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${window.location.origin}/lms/`,
    captchaToken,
  });
  if (!error) return;
  if (error.code === 'captcha_failed') throw new Error(HUMAN_CHECK_FAILED);
  if (error.status === 429) {
    throw new Error('Too many reset emails were asked for. Please wait a while and try again.');
  }
  throw new Error(
    'The reset email could not be sent. Please try again later, or contact Professor Mizpah R.'
  );
}

// Reads the link's key from the address: { accessToken, refreshToken }, { expired: true } for a
// link that no longer works, or null when this is not a reset link.
export function readResetLink(hash = window.location.hash) {
  const params = new URLSearchParams(hash.replace(/^#/, ''));
  if (params.get('type') === 'recovery' && params.get('access_token')) {
    return {
      accessToken: params.get('access_token'),
      refreshToken: params.get('refresh_token') || '',
    };
  }
  return params.get('error_code') ? { expired: true } : null;
}

// Opens the link in a client kept only in memory, so leaving the page without choosing a password
// does not leave anyone signed in. Returns null when the link no longer works.
export async function openResetLink({ accessToken, refreshToken }) {
  const client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: {
      detectSessionInUrl: false,
      persistSession: false,
      autoRefreshToken: false,
      storageKey: 'mizpah-password-reset',
    },
  });
  const { data, error } = await client.auth.setSession({
    access_token: accessToken,
    refresh_token: refreshToken,
  });
  if (error || !data.user) return null;
  const { data: profile } = await client
    .from('profiles')
    .select('role')
    .eq('id', data.user.id)
    .maybeSingle();
  // An account with an authenticator app must also give its code before the password can change
  const factorIds = (data.user.factors || [])
    .filter((f) => f.factor_type === 'totp' && f.status === 'verified')
    .map((f) => f.id);
  return {
    client,
    userId: data.user.id,
    email: data.user.email,
    isProfessor: profile?.role === 'professor',
    factorIds,
  };
}

const SAVE_ERRORS = {
  same_password: 'This is your current password. Please choose a new one.',
  weak_password: 'Please choose a stronger password.',
  session_expired: 'This link has expired. Please ask for a new one.',
  session_not_found: 'This link has expired. Please ask for a new one.',
};

export async function saveNewPassword({ client, userId, factorIds }, { password, code }) {
  const { data: level } = await client.auth.mfa.getAuthenticatorAssuranceLevel();
  if (factorIds.length && level?.currentLevel !== 'aal2') {
    let codeError;
    for (const factorId of factorIds) {
      ({ error: codeError } = await client.auth.mfa.challengeAndVerify({ factorId, code }));
      if (!codeError || codeError.status === 429) break;
    }
    if (codeError) {
      throw new Error(
        codeError.status === 429
          ? 'Too many tries. Please wait a few minutes and try again.'
          : 'The 6-digit code is not right. Use the newest code in your authenticator app.'
      );
    }
  }
  const { error } = await client.auth.updateUser({ password });
  if (error) {
    throw new Error(SAVE_ERRORS[error.code] || 'The password was not saved. Please try again.');
  }
  // Signs this account out everywhere, in case someone else knew the old password
  await client.auth.signOut({ scope: 'global' });
  const { data } = await supabase.auth.getSession();
  if (data.session?.user.id === userId) await signOut();
}
