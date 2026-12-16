import { useCallback, useEffect, useRef, useState } from 'react';
import { loadContent, saveContent } from './siteApi';

const SAVE_DELAY_MS = 1000;

function readCache(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}

/**
 * Content stored in the database and shared by everyone.
 * Changes are saved automatically, but only for the professor (`canSave`) and only after the
 * current version has loaded, so a failed load can never overwrite saved work.
 */
export function useSharedContent(key, { defaults, enabled = true, canSave = false, cache = false }) {
  const cacheKey = `mizpah_content_${key}`;
  const [data, setData] = useState(() => {
    const cached = cache ? readCache(cacheKey) : null;
    return cached ? { ...defaults, ...cached } : defaults;
  });
  const [loaded, setLoaded] = useState(false);
  const [isSavedOnce, setIsSavedOnce] = useState(false);
  const [status, setStatus] = useState('idle'); // idle | saving | saved | error | load-error
  const [canUndo, setCanUndo] = useState(false);
  const dataRef = useRef(data);
  const savedRef = useRef(null);
  const undoRef = useRef(null);
  const undoTimerRef = useRef(null);
  const queueRef = useRef(Promise.resolve(true));

  useEffect(() => {
    dataRef.current = data;
  }, [data]);

  const isDirty = useCallback(
    () => savedRef.current !== null && JSON.stringify(dataRef.current) !== savedRef.current,
    []
  );

  const refresh = useCallback(async () => {
    if (isDirty()) return;
    try {
      const saved = await loadContent(key);
      if (isDirty()) return;
      const next = saved ? { ...defaults, ...saved } : defaults;
      savedRef.current = JSON.stringify(next);
      dataRef.current = next;
      setData(next);
      setLoaded(true);
      setIsSavedOnce(Boolean(saved));
      setStatus((prev) => (prev === 'load-error' ? 'idle' : prev));
      if (cache && saved) {
        try {
          localStorage.setItem(cacheKey, savedRef.current);
        } catch {
          // The cache only speeds up the next visit
        }
      }
    } catch {
      if (savedRef.current === null) setStatus('load-error');
    }
  }, [cache, cacheKey, defaults, isDirty, key]);

  // Load on start and whenever the tab is reopened
  useEffect(() => {
    if (!enabled) {
      savedRef.current = null;
      dataRef.current = defaults;
      setData(defaults);
      setLoaded(false);
      setStatus('idle');
      return undefined;
    }
    refresh();
    window.addEventListener('focus', refresh);
    return () => window.removeEventListener('focus', refresh);
  }, [defaults, enabled, refresh]);

  const save = useCallback(() => {
    queueRef.current = queueRef.current.then(async () => {
      if (!isDirty()) return true;
      const previousSaved = savedRef.current;
      const json = JSON.stringify(dataRef.current);
      setStatus('saving');
      try {
        await saveContent(key, JSON.parse(json));
        savedRef.current = json;
        setIsSavedOnce(true);
        setStatus(isDirty() ? 'saving' : 'saved');
        if (previousSaved && previousSaved !== json) {
          undoRef.current = previousSaved;
          setCanUndo(true);
          if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
          undoTimerRef.current = setTimeout(() => {
            setCanUndo(false);
            undoRef.current = null;
          }, 6000);
        }
        return true;
      } catch {
        setStatus('error');
        return false;
      }
    });
    return queueRef.current;
  }, [isDirty, key]);

  const undo = useCallback(() => {
    if (!undoRef.current) return;
    const prev = JSON.parse(undoRef.current);
    undoRef.current = null;
    setCanUndo(false);
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    dataRef.current = prev;
    setData(prev);
  }, []);

  useEffect(() => {
    if (!canSave || !loaded) return undefined;
    if (JSON.stringify(data) === savedRef.current) {
      setStatus((prev) => (prev === 'saving' || prev === 'error' ? 'saved' : prev));
      return undefined;
    }
    setStatus('saving');
    const timer = setTimeout(save, SAVE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [canSave, data, loaded, save]);

  // Warn before closing the tab while a change is still being saved
  useEffect(() => {
    if (!canSave) return undefined;
    const onBeforeUnload = (event) => {
      if (isDirty()) event.preventDefault();
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [canSave, isDirty]);

  return { data, setData, loaded, isSavedOnce, status, save, refresh, canUndo, undo };
}
