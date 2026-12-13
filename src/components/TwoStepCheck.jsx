import { useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { finishTwoStep, startTwoStepSetup } from '../lms/lmsApi';

/**
 * The second sign-in step for the professor account: a 6-digit code from an authenticator app
 * (Google Authenticator, Microsoft Authenticator and the like). The first time, it links the app.
 * `step` is { twoStep: 'verify', factorId } or { twoStep: 'enroll' }.
 */
export default function TwoStepCheck({ step, onDone, onCancel, inputClassName, inputStyle, buttonClassName, buttonStyle, mutedStyle }) {
  const enrolling = step.twoStep === 'enroll';
  const [setup, setSetup] = useState(null);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!enrolling) return undefined;
    let active = true;
    startTwoStepSetup()
      .then((result) => active && setSetup(result))
      .catch((err) => active && setError(err.message));
    return () => {
      active = false;
    };
  }, [enrolling]);

  const factorId = enrolling ? setup?.factorId : step.factorId;

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (busy || !factorId) return;
    setBusy(true);
    setError('');
    try {
      const result = await finishTwoStep(factorId, code.replace(/\s/g, ''));
      if (result.user) onDone(result.user);
      else {
        setError(result.message);
        setCode('');
      }
    } catch {
      setError('The code was not checked. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="flex items-start gap-2">
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
        <div>
          <p className="text-sm font-bold">
            {enrolling ? 'Set up two-step sign-in' : 'Enter your 6-digit code'}
          </p>
          <p className="mt-1 text-xs" style={mutedStyle}>
            {enrolling
              ? 'Editing the website now needs a code from an authenticator app on your phone, as well as your password. Open Google Authenticator or Microsoft Authenticator, add an account, and scan this code.'
              : 'Open your authenticator app and type the code shown for mizpah360.in.'}
          </p>
        </div>
      </div>

      {enrolling && setup && (
        <div className="space-y-2 text-center">
          <img
            src={setup.qrCode}
            alt="QR code to add this account to an authenticator app"
            width={176}
            height={176}
            className="mx-auto rounded-xl bg-white p-2"
          />
          <p className="text-xs" style={mutedStyle}>
            Can't scan? Type this key in the app instead:
          </p>
          <p className="select-all break-all font-mono text-xs font-bold">{setup.secret}</p>
        </div>
      )}
      {enrolling && !setup && !error && (
        <p role="status" className="text-xs" style={mutedStyle}>
          Preparing your QR code…
        </p>
      )}

      <div>
        <label htmlFor="two-step-code" className="mb-1.5 block text-sm font-bold">
          6-digit code
        </label>
        <input
          id="two-step-code"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9 ]{6,7}"
          maxLength={7}
          required
          value={code}
          onChange={(event) => setCode(event.target.value)}
          className={inputClassName}
          style={inputStyle}
        />
      </div>

      {error && (
        <p role="alert" className="rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700">
          {error}
        </p>
      )}

      <button type="submit" disabled={busy || !factorId} className={buttonClassName} style={buttonStyle}>
        {busy ? 'Checking…' : enrolling ? 'Turn On and Sign In' : 'Verify and Sign In'}
      </button>
      {onCancel && (
        <button
          type="button"
          onClick={onCancel}
          className="w-full text-xs font-bold underline cursor-pointer"
          style={mutedStyle}
        >
          Cancel and sign out
        </button>
      )}
    </form>
  );
}
