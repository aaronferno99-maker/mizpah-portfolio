import { supabase } from './lms/lmsApi';

const MEDIA_BUCKET = 'site-media';
const MAX_FILE_BYTES = 50 * 1024 * 1024;

// Returns the saved content for 'portfolio', 'blog' or 'lms', or null when nothing is saved yet.
export async function loadContent(key) {
  const { data, error } = await supabase
    .from('site_content')
    .select('data')
    .eq('key', key)
    .maybeSingle();
  if (error) throw error;
  return data ? data.data : null;
}

export async function saveContent(key, data) {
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
