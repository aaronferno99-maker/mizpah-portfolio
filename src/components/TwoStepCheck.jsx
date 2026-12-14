import { useEffect, useRef, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { addDeviceStep, finishTwoStep, startTwoStepSetup } from '../lms/lmsApi';

/**
 * The second sign-in step for the professor account: a 6-digit code from an authenticator app
 * (Google Authenticator, Microsoft Authenticator and the like). The first time, it links the app.
 * `step` is { twoStep: 'verify', factorIds } or { twoStep: 'enroll' }; add `extra: true` to link
 * one more device for a professor who is already signed in, or `confirm: true` to ask for the code
 * once before that.
 */
export default function TwoStepCheck({ step, onDone, onCancel, inputClassName, inputStyle, buttonClassName, buttonStyle, mutedStyle }) {
  const enrolling = step.twoStep === 'enroll';
  const [setup, setSetup] = useState(null);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [remember, setRemember] = useState(true);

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

  const factorId = enrolling ? setup?.factorId : step.factorIds;

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (busy || !factorId) return;
    setBusy(true);
    setError('');
    try {
      const result = await finishTwoStep(
        factorId,
        code.replace(/\s/g, ''),
        step.extra || step.confirm ? undefined : remember
      );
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
            {step.confirm
              ? 'Confirm it is you'
              : step.extra
              ? 'Add another device'
              : enrolling ? 'Set up two-step sign-in' : 'Enter your 6-digit code'}
          </p>
          <p className="mt-1 text-xs" style={mutedStyle}>
            {step.confirm
              ? 'Before adding another phone, type the 6-digit code from an authenticator app that is already linked.'
              : step.extra
              ? 'Open Google Authenticator or Microsoft Authenticator on the other phone or tablet, add an account, and scan this code. After this, a code from either device works.'
              : enrolling
              ? 'Editing the website now needs a code from an authenticator app on your phone, as well as your password. Open Google Authenticator or Microsoft Authenticator, add an account, and scan this code.'
              : 'Open your authenticator app on any of your linked devices and type the code shown for mizpah360.in.'}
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
          {!step.extra && (
            <p className="text-xs" style={mutedStyle}>
              Want a backup? Scan this same code with a second phone or tablet now, and either one
              will work.
            </p>
          )}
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

      {!step.extra && !step.confirm && (
        <label className="flex items-start gap-2 text-xs" style={mutedStyle}>
          <input
            type="checkbox"
            checked={remember}
            onChange={(event) => setRemember(event.target.checked)}
            className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer"
          />
          <span>
            Remember this device for 30 days, so the code is not asked again here. Untick this on
            a shared or public computer.
          </span>
        </label>
      )}

      {error && (
        <p role="alert" className="rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700">
          {error}
        </p>
      )}

      <button type="submit" disabled={busy || !factorId} className={buttonClassName} style={buttonStyle}>
        {busy
          ? 'Checking…'
          : step.confirm
          ? 'Continue'
          : step.extra
          ? 'Add This Device'
          : enrolling ? 'Turn On and Sign In' : 'Verify and Sign In'}
      </button>
      {onCancel && (
        <button
          type="button"
          onClick={onCancel}
          className="w-full text-xs font-bold underline cursor-pointer"
          style={mutedStyle}
        >
          {step.extra || step.confirm ? 'Cancel' : 'Cancel and sign out'}
        </button>
      )}
    </form>
  );
}

/** Lets the signed-in professor link one more phone or tablet. */
export function AddDeviceDialog({ open, onClose }) {
  const dialogRef = useRef(null);
  // undefined while checking, null when linking can start, or the code step to pass first
  const [step, setStep] = useState(undefined);
  useEffect(() => {
    if (!open) return undefined;
    let active = true;
    setStep(undefined);
    addDeviceStep()
      .then((next) => active && setStep(next))
      .catch(() => active && setStep(null));
    return () => {
      active = false;
    };
  }, [open]);
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);
  const fieldStyle = { backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-strong)', color: 'var(--text-primary)' };
  return (
    <dialog
      ref={dialogRef}
      aria-label="Add another device"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-3xl p-6 shadow-2xl backdrop:bg-black/65"
      style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-strong)', color: 'var(--text-primary)' }}
    >
      {open && step === undefined && (
        <p role="status" className="text-sm" style={{ color: 'var(--text-secondary)' }}>
          Loading…
        </p>
      )}
      {open && step !== undefined && (
        <TwoStepCheck
          key={step ? 'confirm' : 'enroll'}
          step={step ? { ...step, confirm: true } : { twoStep: 'enroll', extra: true }}
          onDone={step ? () => setStep(null) : onClose}
          onCancel={onClose}
          inputClassName="min-h-11 w-full rounded-xl px-3.5 text-center font-mono text-lg tracking-[0.3em]"
          inputStyle={fieldStyle}
          buttonClassName="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full text-sm font-bold cursor-pointer"
          buttonStyle={{ backgroundColor: '#2f74dc', color: '#ffffff' }}
          mutedStyle={{ color: 'var(--text-secondary)' }}
        />
      )}
    </dialog>
  );
}
