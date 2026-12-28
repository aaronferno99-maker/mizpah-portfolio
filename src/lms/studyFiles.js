import { useEffect, useState } from 'react';
import { supabase } from './lmsApi';

// Study files (PDF, slides, Word) are private: they open only for approved, signed-in accounts.
// Items keep a reference to their file in `previewUrl`: "study-files/<name>", or for older items
// the address the file had in the public bucket, where it has the same name.
const PRIVATE_BUCKET = 'study-files';
const PUBLIC_BUCKET = 'site-media';
const DOCUMENT = /\.(pdf|pptx?|docx?|txt)$/i;

function studyFileName(reference) {
  const match = /(?:^study-files\/|\/object\/public\/site-media\/)([^/?#]+)$/.exec(reference || '');
  return match && DOCUMENT.test(match[1]) ? match[1] : null;
}

// Returns the reference to store with the item
export async function uploadStudyFile(file, name = '') {
  if (file.size > 50 * 1024 * 1024) throw new Error('This file is larger than 50 MB.');
  const extension = (name.split('.').pop() || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const path = `${crypto.randomUUID()}.${extension}`;
  const { error } = await supabase.storage
    .from(PRIVATE_BUCKET)
    .upload(path, file, { contentType: file.type || undefined });
  if (error) {
    throw new Error('The file was not uploaded. Check your connection and the file type, then try again.');
  }
  return `${PRIVATE_BUCKET}/${path}`;
}

async function openStudyFile(reference) {
  const name = studyFileName(reference);
  if (!name) return (await fetch(reference)).blob();
  const { data, error } = await supabase.storage.from(PRIVATE_BUCKET).download(name);
  if (!error) return data;
  // An older file that has not been moved yet
  if (/^https:/.test(reference)) {
    const response = await fetch(reference);
    if (response.ok) return response.blob();
  }
  throw error;
}

/** Downloads a study file with the reader's own sign-in. `url` works only inside this page. */
export function useStudyFile(reference) {
  const [state, setState] = useState({ file: null, url: undefined, error: false });
  useEffect(() => {
    setState({ file: null, url: undefined, error: false });
    if (!reference) return undefined;
    let active = true;
    let url;
    openStudyFile(reference)
      .then((file) => {
        if (!active) return;
        url = URL.createObjectURL(file);
        setState({ file, url, error: false });
      })
      .catch(() => active && setState({ file: null, url: undefined, error: true }));
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [reference]);
  return state;
}

/**
 * Moves documents left in the public bucket into the private one. Runs when the professor opens the
 * site and does nothing once they have moved. A public copy goes only after its private copy is
 * confirmed, and never while the public website itself links to it.
 */
export async function moveStudyFilesToPrivate(publicContent) {
  const from = supabase.storage.from(PUBLIC_BUCKET);
  const { data: files, error } = await from.list('', { limit: 1000 });
  if (error) throw error;
  const linked = JSON.stringify(publicContent);
  const names = files.map((f) => f.name).filter((name) => DOCUMENT.test(name) && !linked.includes(name));
  if (!names.length) return;

  // A copy that already exists gives an error here, so the list below is what counts
  for (const name of names) await from.copy(name, name, { destinationBucket: PRIVATE_BUCKET });
  const { data: moved, error: listError } = await supabase.storage
    .from(PRIVATE_BUCKET)
    .list('', { limit: 1000 });
  if (listError) throw listError;
  const sizes = new Map(moved.map((f) => [f.name, f.metadata?.size]));
  const safe = files
    .filter((f) => names.includes(f.name) && f.metadata?.size > 0 && sizes.get(f.name) === f.metadata.size)
    .map((f) => f.name);
  if (safe.length) await from.remove(safe);
}
