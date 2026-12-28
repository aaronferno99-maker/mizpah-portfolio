import { useRef, useState } from 'react';
import { ArrowLeft, Mail } from 'lucide-react';
import HumanCheck from './HumanCheck';
import { sendPasswordReset } from './passwordReset';

export default function ForgotPassword({ initialEmail, onBack }) {
  const [email, setEmail] = useState(initialEmail);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const humanCheck = useRef(null);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    setSent(false);
    try {
      const captchaToken = await humanCheck.current.pass();
      await sendPasswordReset(email.trim(), captchaToken);
      setSent(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor="lms-reset-email" className="mb-1.5 block text-sm font-bold text-indigo-950">
          Email Address <span aria-hidden="true">*</span>
        </label>
        <div className="relative">
          <Mail
            className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-violet-500"
            aria-hidden="true"
          />
          <input
            id="lms-reset-email"
            name="email"
            type="email"
            required
            autoComplete="username"
            spellCheck={false}
            enterKeyHint="send"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="clay-input ps-10!"
          />
        </div>
      </div>

      {sent && (
        <p
          role="status"
          className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-900"
        >
          If this email has an account, a reset link is on its way. Open it to choose a new
          password. If you don't see it in a few minutes, check your spam folder.
        </p>
      )}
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
        {busy ? 'Please wait…' : sent ? 'Send Again' : 'Send Reset Link'}
      </button>
      <button
        type="button"
        onClick={onBack}
        className="inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-violet-700 hover:underline cursor-pointer"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to sign in
      </button>
    </form>
  );
}
