import { useEffect, useState } from 'react';
import { supabase } from './lms/lmsApi';
import { SITE_URL } from './site';

// The India date this browser was last counted on. No name or id is kept or sent.
const COUNTED_KEY = 'mizpah_visit_counted_v1';

const indiaDay = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });

// Test copies of the site and search-engine robots are not visitors
function isRealVisit() {
  const { hostname } = window.location;
  return (
    hostname.replace(/^www\./, '') === new URL(SITE_URL).hostname &&
    !navigator.webdriver &&
    !/bot|crawl|spider|slurp|lighthouse/i.test(navigator.userAgent)
  );
}

async function loadCount(isProfessor) {
  let lastCounted;
  let canRemember = true;
  try {
    lastCounted = localStorage.getItem(COUNTED_KEY);
  } catch {
    // Without storage this browser would be counted again on every page load
    canRemember = false;
  }
  const today = indiaDay();
  const shouldCount = canRemember && !isProfessor && lastCounted !== today && isRealVisit();
  const { data, error } = shouldCount
    ? await supabase.rpc('record_visit', { first_visit: !lastCounted })
    : await supabase.rpc('visitor_count');
  if (error) throw error;
  if (shouldCount) {
    try {
      localStorage.setItem(COUNTED_KEY, today);
    } catch {
      // Storage is full
    }
  }
  return data;
}

// One request for each page load, even if the hook runs again
let request;

/** Counts this visit once sign-in is known. Returns { total, since }, or null until it loads. */
export function useVisitorCount(ready, isProfessor) {
  const [count, setCount] = useState(null);
  useEffect(() => {
    if (!ready) return undefined;
    let active = true;
    request ??= loadCount(isProfessor);
    request
      .then((data) => active && setCount(data))
      .catch(() => {
        // The footer simply leaves the number out
      });
    return () => {
      active = false;
    };
  }, [ready, isProfessor]);
  return count;
}
