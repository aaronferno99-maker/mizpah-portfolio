import { useRef, useState } from 'react';
import { supabase } from './lmsApi';

const NOT_SENT = 'Your answer was not checked. Please check your connection and try again.';
const BLANK = { key: {}, submitted: false, busy: false, error: '' };

function score(questions, answers) {
  const correctCount = questions.filter((q, i) => answers[i] === q.correctIndex).length;
  const total = questions.length;
  return { correctCount, total, pct: total ? Math.round((correctCount / total) * 100) : 0, answers };
}

async function callServer(name, args) {
  const { data, error } = await supabase.rpc(name, args);
  if (error) throw error;
  return data;
}

/**
 * Marks a quiz. A student's copy comes without answers (`answersHidden`), so the server marks it
 * and sends each answer back. The professor, and a student retaking a finished quiz, already
 * have the answers and are marked here.
 *   mark(index, choice) -> { pick, isCorrect }, or null when it could not be checked
 *   submit(answers)     -> { correctCount, total, pct, answers, isRetake }, or null. The server keeps
 *                          the first finish, so a retake is practice and is not recorded.
 * `isOpen()` on a result tells whether the same quiz is still on screen.
 */
export function useQuizMarking(item) {
  const [state, setState] = useState({ item, ...BLANK });
  const openItem = useRef(item);
  openItem.current = item;
  const busyItem = useRef(null);

  const current = state.item === item ? state : BLANK;
  const merge = (key) => (item?.questions || []).map((q, i) => (key[i] ? { ...q, ...key[i] } : q));
  const questions = merge(current.key);

  const update = (change) => {
    if (openItem.current !== item) return;
    setState((prev) => {
      const base = prev.item === item ? prev : { item, ...BLANK };
      return { ...base, ...change(base) };
    });
  };
  const isOpen = () => openItem.current === item;

  const ask = async (name, args) => {
    if (busyItem.current === item) return null;
    busyItem.current = item;
    update(() => ({ busy: true, error: '' }));
    try {
      const data = await callServer(name, args);
      update(() => ({ busy: false }));
      return data;
    } catch {
      update(() => ({ busy: false, error: NOT_SENT }));
      return null;
    } finally {
      if (busyItem.current === item) busyItem.current = null;
    }
  };

  const mark = async (index, choice) => {
    const known = questions[index];
    if (!item.answersHidden || current.submitted || Number.isInteger(known.correctIndex)) {
      return { pick: choice, isCorrect: choice === known.correctIndex, isOpen };
    }
    const data = await ask('quiz_check', { quiz_id: item.id, question: index, choice });
    if (!data) return null;
    const { pick, ...answer } = data;
    update((prev) => ({ key: { ...prev.key, [index]: answer } }));
    return { pick, isCorrect: pick === answer.correctIndex, isOpen };
  };

  const submit = async (answers) => {
    if (!item.answersHidden || current.submitted) return { ...score(questions, answers), isRetake: true, isOpen };
    const data = await ask('quiz_submit', { quiz_id: item.id, answers });
    if (!data) return null;
    update(() => ({ key: data.key, submitted: true }));
    return { ...score(merge(data.key), data.picks), isRetake: false, isOpen };
  };

  return { questions, mark, submit, busy: current.busy, error: current.error };
}

export const RETAKE_NOTE = 'This was a practice retake. Your first score is the one that counts.';

/** Where to continue a quiz the student left half-way. */
export function firstUnanswered(item) {
  const count = item?.questions?.length || 0;
  for (let i = 0; i < count; i += 1) if (item.myPicks?.[i] == null) return i;
  return item?.myPicks ? Math.max(0, count - 1) : 0;
}
