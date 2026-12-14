import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, FileText, KeyRound, Lock, Mail, Send, ShieldCheck, Trash2, X } from 'lucide-react';
import {
  checkCvAccess,
  createCvCode,
  listCvRequests,
  removeCvCode,
  removeCvRequest,
  requestCv,
  setCvRequestStatus,
} from '../siteApi';

const EMPTY_FORM = { name: '', email: '', institution: '', purpose: '' };

export default function CvRequestModal({ open, onClose, profile, isProfessor = false }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [submittedNotice, setSubmittedNotice] = useState('');
  const [sending, setSending] = useState(false);
  const [unlockInput, setUnlockInput] = useState('');
  const [unlockStatus, setUnlockStatus] = useState({ checked: false, approved: false, message: '' });
  const [checking, setChecking] = useState(false);
  const [newApproveEmail, setNewApproveEmail] = useState('');
  const [list, setList] = useState({ requests: [], codes: [] });
  const [listError, setListError] = useState('');

  const refresh = useCallback(async () => {
    try {
      setList(await listCvRequests());
      setListError('');
    } catch (err) {
      setListError(err.message);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    setSubmittedNotice('');
    setUnlockStatus({ checked: false, approved: false, message: '' });
    if (isProfessor) refresh();
  }, [open, isProfessor, refresh]);

  if (!open) return null;

  const run = async (action) => {
    try {
      await action();
    } catch (err) {
      setListError(err.message);
    }
    refresh();
  };

  const handleRequestSubmit = async (e) => {
    e.preventDefault();
    if (sending) return;
    setSending(true);
    setSubmittedNotice('');
    const entry = { ...form, name: form.name.trim(), email: form.email.trim().toLowerCase() };
    try {
      await requestCv(entry);
      if (await checkCvAccess(entry.email)) {
        setUnlockInput(entry.email);
        setUnlockStatus({
          checked: true,
          approved: true,
          message: 'Your email is already approved by Mizpah R. You can download the CV below.',
        });
      } else {
        setSubmittedNotice(
          `Request sent for ${entry.name} (${entry.email}). Once Mizpah R accepts it, enter your email or approval code below to unlock the CV download.`
        );
      }
      setForm(EMPTY_FORM);
    } catch (err) {
      setSubmittedNotice(err.message);
    } finally {
      setSending(false);
    }
  };

  const handleCheckUnlock = async (e) => {
    e.preventDefault();
    const val = unlockInput.trim();
    if (!val || checking) return;
    setChecking(true);
    try {
      const isApproved = await checkCvAccess(val);
      setUnlockStatus({
        checked: true,
        approved: isApproved,
        message: isApproved
          ? 'Access approved by Mizpah R! Click Download CV below.'
          : 'Not approved yet. Please wait for Mizpah R to accept your request.',
      });
    } catch (err) {
      setUnlockStatus({ checked: true, approved: false, message: err.message });
    } finally {
      setChecking(false);
    }
  };

  const approveEmail = (email) =>
    run(async () => {
      const clean = String(email || '').trim().toLowerCase();
      const existing = list.requests.find((r) => r.email.toLowerCase() === clean);
      if (existing) await setCvRequestStatus(existing.id, 'approved');
      else {
        await requestCv({ name: 'Added by Mizpah R', email: clean, institution: '', purpose: '' });
        const { requests } = await listCvRequests();
        const added = requests.find((r) => r.email.toLowerCase() === clean);
        if (added) await setCvRequestStatus(added.id, 'approved');
      }
    });

  const approvedEmails = list.requests.filter((r) => r.status === 'approved').map((r) => r.email);
  const approvedCodes = list.codes;
  const requests = list.requests.filter((r) => r.status !== 'approved');

  const contactEmail = profile?.email || 'mizpah.r@example.com';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="cv-request-title"
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-[#070d1f]/85 p-4 backdrop-blur-md"
    >
      <div className="my-auto w-full max-w-2xl rounded-3xl border border-amber-400/25 bg-[#0e1a38] p-6 text-white shadow-2xl sm:p-8">
        <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-4">
          <div>
            <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-extrabold uppercase tracking-widest text-amber-300">
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Protected Academic CV</span>
            </p>
            <h2 id="cv-request-title" className="mt-1 font-serif text-2xl font-bold text-white">
              Request Curriculum Vitae Access
            </h2>
            <p className="mt-1 text-xs text-slate-300">
              CV downloads are available only after Mizpah R accepts your request.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close CV request modal"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white hover:bg-white/20 cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Client / Professor Acceptance Management */}
        {isProfessor ? (
          <div className="mt-5 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-400/30 bg-emerald-500/10 p-4">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-200">
                <ShieldCheck className="h-4 w-4 text-emerald-300" aria-hidden="true" />
                <span>Signed in as Mizpah R — Approve requesters or download directly</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  window.print();
                }}
                className="inline-flex items-center gap-1.5 rounded-full bg-amber-400 px-4 py-2 text-xs font-extrabold text-[#0f2043] hover:bg-amber-300 cursor-pointer"
              >
                <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Download CV</span>
              </button>
            </div>

            {/* Add Approved Email */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4 space-y-2.5">
                <p className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
                  Approve by Email
                </p>
                <div className="flex gap-2">
                  <input
                    type="email"
                    value={newApproveEmail}
                    onChange={(e) => setNewApproveEmail(e.target.value)}
                    placeholder="requester@university.edu"
                    className="w-full rounded-xl border border-white/20 bg-[#081026] px-3 py-2 text-xs text-white placeholder:text-slate-400"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (newApproveEmail.trim()) approveEmail(newApproveEmail);
                      setNewApproveEmail('');
                    }}
                    className="shrink-0 rounded-xl bg-emerald-500 px-3 py-2 text-xs font-extrabold text-slate-950 hover:bg-emerald-400 cursor-pointer"
                  >
                    Accept
                  </button>
                </div>
                {approvedEmails.length > 0 && (
                  <ul className="space-y-1.5 pt-1">
                    {approvedEmails.map((em) => (
                      <li
                        key={em}
                        className="flex items-center justify-between gap-2 rounded-lg bg-white/10 px-2.5 py-1.5 text-xs"
                      >
                        <span className="truncate">{em}</span>
                        <button
                          type="button"
                          onClick={() => {
                            const req = list.requests.find((r) => r.email === em);
                            if (req) run(() => removeCvRequest(req.id));
                          }}
                          aria-label={`Revoke ${em}`}
                          className="text-rose-300 hover:text-rose-200 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Add Approval Passcode */}
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4 space-y-2.5">
                <p className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
                  Approval Codes
                </p>
                <p className="text-[11px] text-slate-300">
                  Give a code to someone you trust. It unlocks the CV until you remove it.
                </p>
                <button
                  type="button"
                  onClick={() => run(createCvCode)}
                  className="rounded-xl bg-amber-400 px-3 py-2 text-xs font-extrabold text-[#0f2043] hover:bg-amber-300 cursor-pointer"
                >
                  Create a new code
                </button>
                {approvedCodes.length > 0 && (
                  <ul className="space-y-1.5 pt-1">
                    {approvedCodes.map((cd) => (
                      <li
                        key={cd}
                        className="flex items-center justify-between gap-2 rounded-lg bg-white/10 px-2.5 py-1.5 font-mono text-xs"
                      >
                        <span>{cd}</span>
                        <button
                          type="button"
                          onClick={() => run(() => removeCvCode(cd))}
                          aria-label={`Remove code ${cd}`}
                          className="text-rose-300 hover:text-rose-200 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            {listError && (
              <p role="alert" className="rounded-xl border border-rose-400/40 bg-rose-500/15 p-3 text-xs text-rose-200">
                {listError}
              </p>
            )}

            {/* Requests sent from the website */}
            {requests.length > 0 && (
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4 space-y-2">
                <p className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
                  Submitted CV Requests ({requests.length})
                </p>
                <ul className="space-y-2">
                  {requests.map((req) => {
                    const accepted = req.status === 'approved';
                    return (
                      <li
                        key={req.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#081026] p-3 text-xs"
                      >
                        <div>
                          <p className="font-bold text-white">
                            {req.name} ({req.email})
                          </p>
                          <p className="text-slate-300">
                            {req.institution} {req.purpose ? `• ${req.purpose}` : ''}
                          </p>
                          <p className="text-slate-400">
                            {new Date(req.created_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
                            {req.status === 'declined' ? ' • Declined' : ''}
                          </p>
                        </div>
                        {accepted ? (
                          <span className="rounded-full bg-emerald-500/20 px-3 py-1 font-bold text-emerald-300">
                            Accepted
                          </span>
                        ) : (
                          <span className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => run(() => setCvRequestStatus(req.id, 'approved'))}
                              className="rounded-full bg-emerald-500 px-3 py-1 font-extrabold text-slate-950 hover:bg-emerald-400 cursor-pointer"
                            >
                              Accept Request
                            </button>
                            <button
                              type="button"
                              onClick={() => run(() => removeCvRequest(req.id))}
                              aria-label={`Remove request from ${req.email}`}
                              className="rounded-full border border-white/20 px-2 py-1 text-rose-300 hover:text-rose-200 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </div>
        ) : (
          /* Public Visitor Flow: Request CV OR Verify Acceptance to Download */
          <div className="mt-5 space-y-5">
            <form onSubmit={handleRequestSubmit} className="space-y-3 rounded-2xl border border-white/10 bg-white/5 p-4">
              <p className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
                1. Submit a CV Request
              </p>
              <div className="grid gap-2.5 sm:grid-cols-2">
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  maxLength={100}
                  placeholder="Your Full Name *"
                  className="rounded-xl border border-white/20 bg-[#081026] px-3 py-2 text-xs text-white placeholder:text-slate-400"
                />
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                  placeholder="Your Email *"
                  className="rounded-xl border border-white/20 bg-[#081026] px-3 py-2 text-xs text-white placeholder:text-slate-400"
                />
                <input
                  type="text"
                  required
                  value={form.institution}
                  onChange={(e) => setForm((f) => ({ ...f, institution: e.target.value }))}
                  maxLength={150}
                  placeholder="Institution / Organization *"
                  className="rounded-xl border border-white/20 bg-[#081026] px-3 py-2 text-xs text-white placeholder:text-slate-400"
                />
                <input
                  type="text"
                  required
                  value={form.purpose}
                  onChange={(e) => setForm((f) => ({ ...f, purpose: e.target.value }))}
                  maxLength={300}
                  placeholder="Purpose (e.g. Faculty Hiring / Collaboration) *"
                  className="rounded-xl border border-white/20 bg-[#081026] px-3 py-2 text-xs text-white placeholder:text-slate-400"
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <a
                  href={`mailto:${encodeURIComponent(contactEmail)}?subject=${encodeURIComponent('CV Request — Mizpah R Portfolio')}`}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-200 hover:underline"
                >
                  <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Or email directly</span>
                </a>
                <button
                  type="submit"
                  disabled={sending}
                  className="inline-flex items-center gap-1.5 rounded-full bg-amber-400 px-5 py-2 text-xs font-extrabold text-[#0f2043] hover:bg-amber-300 cursor-pointer"
                >
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{sending ? 'Sending…' : 'Request CV Access'}</span>
                </button>
              </div>
              {submittedNotice && (
                <p role="status" className="rounded-xl border border-emerald-400/30 bg-emerald-500/15 p-3 text-xs text-emerald-200">
                  {submittedNotice}
                </p>
              )}
            </form>

            {/* Step 2: Check Acceptance & Download */}
            <form onSubmit={handleCheckUnlock} className="space-y-3 rounded-2xl border border-white/10 bg-white/5 p-4">
              <p className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-amber-300">
                <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                <span>2. Already Accepted? Unlock CV Download</span>
              </p>
              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  value={unlockInput}
                  onChange={(e) => setUnlockInput(e.target.value)}
                  placeholder="Enter your approved email or approval code"
                  className="min-w-[200px] flex-1 rounded-xl border border-white/20 bg-[#081026] px-3 py-2 text-xs text-white placeholder:text-slate-400"
                />
                <button
                  type="submit"
                  className="rounded-full border border-white/25 bg-white/15 px-4 py-2 text-xs font-extrabold text-white hover:bg-white/25 cursor-pointer"
                >
                  {checking ? 'Checking…' : 'Verify Acceptance'}
                </button>
              </div>

              {unlockStatus.checked && (
                <div
                  className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3 text-xs ${
                    unlockStatus.approved
                      ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                      : 'border-amber-400/30 bg-amber-500/10 text-amber-200'
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5 font-semibold">
                    <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                    {unlockStatus.message}
                  </span>
                  {unlockStatus.approved && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        window.print();
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400 px-4 py-1.5 font-extrabold text-slate-950 hover:bg-emerald-300 cursor-pointer"
                    >
                      <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Download Approved CV</span>
                    </button>
                  )}
                </div>
              )}
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
