import { useEffect, useRef, useState } from 'react';
import { Eye, EyeOff, LogIn, X } from 'lucide-react';
import { signIn, signOut } from '../lms/lmsApi';
import HumanCheck from '../lms/HumanCheck';
import TwoStepCheck from './TwoStepCheck';

export default function ClientLogin({ open, onClose, onLogin }) {
  const dialogRef = useRef(null);
  const humanCheck = useRef(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [twoStep, setTwoStep] = useState(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);

  const handleClose = () => {
    setPassword('');
    setError('');
    if (twoStep) signOut();
    setTwoStep(null);
    onClose();
  };

  const finish = (user) => {
    setPassword('');
    setTwoStep(null);
    onLogin(user);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      let captchaToken;
      try {
        captchaToken = await humanCheck.current.pass();
      } catch (err) {
        setError(err.message);
        return;
      }
      const result = await signIn({ email: email.trim(), password, role: 'instructor', captchaToken });
      if (result.user) {
        finish(result.user);
      } else if (result.twoStep) {
        setPassword('');
        setTwoStep(result);
      } else {
        setError(result.message);
      }
    } catch {
      setError('Sign-in did not go through. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const inputStyle = {
    backgroundColor: 'var(--bg-elevated)',
    border: '1px solid var(--border-strong)',
    color: 'var(--text-primary)',
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="client-login-title"
      onCancel={(event) => {
        event.preventDefault();
        handleClose();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-3xl p-6 shadow-2xl backdrop:bg-black/65"
      style={{
        backgroundColor: 'var(--bg-surface)',
        border: '1px solid var(--border-strong)',
        color: 'var(--text-primary)',
      }}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 id="client-login-title" className="text-xl font-extrabold">
            Client Login
          </h2>
          <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
            Sign in to add, edit or remove anything on this website.
          </p>
        </div>
        <button
          type="button"
          onClick={handleClose}
          aria-label="Close client login"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full cursor-pointer"
          style={inputStyle}
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {twoStep ? (
        <div className="mt-5">
          <TwoStepCheck
            step={twoStep}
            onDone={finish}
            onCancel={handleClose}
            inputClassName="min-h-11 w-full rounded-xl px-3.5 text-center font-mono text-lg tracking-[0.3em]"
            inputStyle={inputStyle}
            buttonClassName="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full text-sm font-bold cursor-pointer"
            buttonStyle={{ backgroundColor: '#2f74dc', color: '#ffffff' }}
            mutedStyle={{ color: 'var(--text-secondary)' }}
          />
        </div>
      ) : (
      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <div>
          <label htmlFor="client-email" className="mb-1.5 block text-sm font-bold">
            Email
          </label>
          <input
            id="client-email"
            type="email"
            required
            autoComplete="username"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="min-h-11 w-full rounded-xl px-3.5 text-sm"
            style={inputStyle}
          />
        </div>
        <div>
          <label htmlFor="client-password" className="mb-1.5 block text-sm font-bold">
            Password
          </label>
          <div className="relative">
            <input
              id="client-password"
              type={showPassword ? 'text' : 'password'}
              required
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="min-h-11 w-full rounded-xl ps-3.5 pe-12 text-sm"
              style={inputStyle}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-pressed={showPassword}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute end-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg cursor-pointer"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
          <a
            href="/lms/#forgot"
            className="mt-1 inline-flex min-h-11 items-center text-sm font-bold underline underline-offset-4"
          >
            Forgot password?
          </a>
        </div>
        {error && (
          <p
            role="alert"
            className="rounded-xl px-3.5 py-2.5 text-sm font-semibold"
            style={{ backgroundColor: 'var(--error-bg)', color: 'var(--error)' }}
          >
            {error}
          </p>
        )}
        {/* Mounted only while the dialog is open, so ordinary visitors are not checked */}
        {open && <HumanCheck ref={humanCheck} />}
        <button
          type="submit"
          disabled={busy}
          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full text-sm font-bold cursor-pointer"
          style={{ backgroundColor: '#2f74dc', color: '#1a0d00' }}
        >
          <LogIn className="h-4 w-4" aria-hidden="true" />
          {busy ? 'Please wait…' : 'Sign In'}
        </button>
      </form>
      )}
    </dialog>
  );
}
