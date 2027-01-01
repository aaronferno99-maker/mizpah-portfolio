import { supabase } from './lms/lmsApi';

const MEDIA_BUCKET = 'site-media';
const MAX_FILE_BYTES = 50 * 1024 * 1024;

// Returns the saved content for 'portfolio', 'blog' or 'lms', or null when nothing is saved yet.
export async function loadContent(key) {
  if (key === 'lms') {
    // The server leaves out locked quizzes, drafts and unanswered quizzes' answers for students
    const { data, error } = await supabase.rpc('lms_content');
    if (error) throw error;
    return data;
  }
  const { data, error } = await supabase
    .from('site_content')
    .select('data')
    .eq('key', key)
    .maybeSingle();
  if (error) throw error;
  return data ? data.data : null;
}

export async function saveContent(key, data) {
  // A student's copy has quiz questions left out, so it must never replace the full content
  if (key === 'lms' && data.contents?.some((c) => c.needsAccess || c.answersHidden)) throw new Error('Reload the portal, then try again.');
  const { error } = await supabase.from('site_content').upsert({ key, data });
  if (error) throw error;
}

// Uploads an image or study file and returns its web address. Only the professor may do this.
export async function uploadMedia(file, name = '') {
  if (file.size > MAX_FILE_BYTES) throw new Error('This file is larger than 50 MB.');
  const extension = (name.split('.').pop() || file.type.split('/')[1] || 'bin')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
  const path = `${crypto.randomUUID()}.${extension}`;
  const bucket = supabase.storage.from(MEDIA_BUCKET);
  const { error } = await bucket.upload(path, file, {
    contentType: file.type,
    cacheControl: '31536000',
  });
  if (error) {
    throw new Error('The file was not uploaded. Check your connection and the file type, then try again.');
  }
  return bucket.getPublicUrl(path).data.publicUrl;
}

// ---------- CV requests ----------
// Visitors can only send a request and ask "am I approved?". The list itself is for the professor.

export async function requestCv({ name, email, institution, purpose }) {
  const { error } = await supabase.rpc('request_cv', { name, email, institution, purpose });
  if (error) {
    throw new Error(
      error.message === 'busy'
        ? 'Many requests came in just now. Please try again in an hour, or email directly.'
        : 'Your request was not sent. Please check your details and try again.'
    );
  }
}

export async function checkCvAccess(value) {
  const { data, error } = await supabase.rpc('cv_unlock', { value });
  if (error) {
    throw new Error(
      error.message === 'busy'
        ? 'Too many tries just now. Please wait a while and try again.'
        : 'Could not check right now. Please try again.'
    );
  }
  return Boolean(data);
}

export async function listCvRequests() {
  const [requests, codes] = await Promise.all([
    supabase.from('cv_requests').select('id, name, email, institution, purpose, status, created_at').order('created_at', { ascending: false }),
    supabase.from('cv_access_codes').select('code').order('created_at', { ascending: false }),
  ]);
  if (requests.error || codes.error) throw new Error('Could not load CV requests.');
  return { requests: requests.data, codes: codes.data.map((c) => c.code) };
}

export async function setCvRequestStatus(id, status) {
  const { error } = await supabase.from('cv_requests').update({ status }).eq('id', id);
  if (error) throw new Error('That change was not saved.');
}

export async function removeCvRequest(id) {
  const { error } = await supabase.from('cv_requests').delete().eq('id', id);
  if (error) throw new Error('That request was not removed.');
}

// Codes are random, so nobody can guess one
export async function createCvCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.getRandomValues(new Uint8Array(10));
  const raw = Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('');
  const code = `${raw.slice(0, 5)}-${raw.slice(5)}`;
  const { error } = await supabase.from('cv_access_codes').insert({ code });
  if (error) throw new Error('The code was not created.');
  return code;
}

export async function removeCvCode(code) {
  const { error } = await supabase.from('cv_access_codes').delete().eq('code', code);
  if (error) throw new Error('The code was not removed.');
}
