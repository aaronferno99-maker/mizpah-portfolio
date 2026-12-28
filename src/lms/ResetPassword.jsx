import { useEffect, useState } from 'react';
import { openResetLink, saveNewPassword } from './passwordReset';

// Opened from the link in the "forgot password" email.
export default function ResetPassword({ link, onDone, onCancel }) {
  // undefined while the link is checked, null when it no longer works
  const [account, setAccount] = useState(link.expired ? null : undefined);
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [code, setCode] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (link.expired) return undefined;
    let active = true;
    openResetLink(link)
      .catch(() => null)
      .then((result) => active && setAccount(result));
    return () => {
      active = false;
    };
  }, [link]);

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
      await saveNewPassword(account, { password, code: code.replace(/\s/g, '') });
      onDone(account);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  const minLength = account?.isProfessor ? 10 : 8;
  const fields = [
    { id: 'reset-password', label: 'New Password', value: password, onChange: setPassword },
    { id: 'reset-confirm', label: 'Repeat New Password', value: confirmation, onChange: setConfirmation },
  ];

  return (
    <div className="lms-canvas flex min-h-dvh flex-col justify-center px-4 py-8">
      <div className="clay-shell mx-auto w-full max-w-md p-6 sm:p-8">
        <h1 className="text-2xl font-extrabold text-indigo-950">Choose a New Password</h1>
        {account === undefined && (
          <p role="status" className="mt-3 text-sm text-slate-600">
            Checking your link…
          </p>
        )}
        {account === null && (
          <>
            <p role="alert" className="mt-3 text-sm text-slate-700">
              This link has expired or was already used. Please ask for a new one.
            </p>
            <button
              type="button"
              onClick={onCancel}
              className="clay-pill-purple mt-5 min-h-12 w-full px-6 py-3 text-sm font-extrabold cursor-pointer"
            >
              Get a New Link
            </button>
          </>
        )}
        {account && (
          <form onSubmit={handleSubmit} className="mt-2 space-y-4">
            <p className="text-sm break-words text-slate-600">For {account.email}</p>
            {/* Lets password managers save the new password against the right account */}
            <input type="hidden" name="username" autoComplete="username" value={account.email} readOnly />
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
                  minLength={minLength}
                  maxLength={72}
                  autoComplete="new-password"
                  placeholder={`At least ${minLength} characters`}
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
            {account.factorIds.length > 0 && (
              <div>
                <label
                  htmlFor="reset-code"
                  className="mb-1.5 block text-sm font-bold text-indigo-950"
                >
                  6-digit code from your authenticator app
                </label>
                <input
                  id="reset-code"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern="[0-9 ]{6,7}"
                  maxLength={7}
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  className="clay-input"
                />
              </div>
            )}
            {error && (
              <p
                role="alert"
                className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700"
              >
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={busy}
              className="clay-pill-purple min-h-12 w-full px-6 py-3 text-sm font-extrabold cursor-pointer"
            >
              {busy ? 'Please wait…' : 'Save New Password'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
