import { useState } from 'react';
import { GENDERS } from '../data/genders';
import { saveOwnGender } from './lmsApi';

// Asked once of students who joined before the sign-up form had this question.
export default function GenderQuestion({ onSaved }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const choose = async (value) => {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await saveOwnGender(value);
      onSaved();
    } catch {
      setError('Your answer was not saved. Please try again.');
      setBusy(false);
    }
  };

  return (
    <section aria-labelledby="gender-question" className="clay-card p-4 sm:p-5">
      <h2 id="gender-question" className="text-base font-extrabold text-indigo-950">
        One detail for your profile: what is your gender?
      </h2>
      <p className="mt-1 text-xs text-slate-600">
        Only Professor Mizpah R can see your answer. Other students can't.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {GENDERS.map((g) => (
          <button
            key={g.value}
            type="button"
            disabled={busy}
            onClick={() => choose(g.value)}
            className="min-h-11 rounded-full bg-violet-100 px-4 text-sm font-bold text-violet-900 hover:bg-violet-200 cursor-pointer"
          >
            {g.label}
          </button>
        ))}
      </div>
      {error && (
        <p role="alert" className="mt-3 text-xs font-bold text-red-700">
          {error}
        </p>
      )}
    </section>
  );
}
