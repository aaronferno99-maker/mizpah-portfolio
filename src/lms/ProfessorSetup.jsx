import { useRef, useState } from 'react';
import { setUpProfessor } from './lmsApi';
import HumanCheck from './HumanCheck';
import TwoStepCheck from '../components/TwoStepCheck';

export default function ProfessorSetup({ code, onDone }) {
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [twoStep, setTwoStep] = useState(null);
  const humanCheck = useRef(null);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (busy) return;
    if (password !== confirmation) {
      setError('The two passwords do not match.');
      return;
    }
    setError('');
    setBusy(true);
    try {
      const captchaToken = await humanCheck.current.pass();
      const result = await setUpProfessor({ code, password, captchaToken });
      if (result.twoStep) {
        setTwoStep(result);
        setBusy(false);
      } else {
        onDone(result.user || null);
      }
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  const fields = [
    { id: 'setup-password', label: 'New Password', value: password, onChange: setPassword },
    { id: 'setup-confirm', label: 'Repeat New Password', value: confirmation, onChange: setConfirmation },
  ];

  return (
    <div className="lms-canvas flex min-h-dvh flex-col justify-center px-4 py-8">
      <div className="clay-shell mx-auto w-full max-w-md p-6 sm:p-8">
        <h1 className="text-2xl font-extrabold text-indigo-950">Set Professor Password</h1>
        <p className="mt-1 text-sm text-slate-600">
          Choose a password you do not use anywhere else. This link works only once.
        </p>
        {twoStep ? (
          <div className="mt-5 text-indigo-950">
            <TwoStepCheck
              step={twoStep}
              onDone={onDone}
              inputClassName="clay-input text-center font-mono text-lg tracking-[0.3em]"
              buttonClassName="clay-pill-purple min-h-12 w-full px-6 py-3 text-sm font-extrabold cursor-pointer"
              mutedStyle={{ color: '#475569' }}
            />
          </div>
        ) : (
        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {fields.map((field) => (
            <div key={field.id}>
              <label
                htmlFor={field.id}
                className="mb-1.5 block text-sm font-bold text-indigo-950"
              >
                {field.label}
              </label>
              <input
                id={field.id}
                type={show ? 'text' : 'password'}
                required
                minLength={10}
                maxLength={72}
                autoComplete="new-password"
                placeholder="At least 10 characters"
                value={field.value}
                onChange={(e) => field.onChange(e.target.value)}
                className="clay-input"
              />
            </div>
          ))}
          <label className="flex items-center gap-2 text-sm font-semibold text-indigo-950">
            <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} />
            Show passwords
          </label>
          {error && (
            <p
              role="alert"
              className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700"
            >
              {error}
            </p>
          )}
          <div className="text-indigo-950">
            <HumanCheck ref={humanCheck} />
          </div>
          <button
            type="submit"
            disabled={busy}
            className="clay-pill-purple min-h-12 w-full px-6 py-3 text-sm font-extrabold cursor-pointer"
          >
            {busy ? 'Please wait…' : 'Save Password and Sign In'}
          </button>
        </form>
        )}
      </div>
    </div>
  );
}
