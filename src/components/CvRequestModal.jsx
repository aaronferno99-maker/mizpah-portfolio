import { useEffect, useState } from 'react';
import { CheckCircle2, FileText, KeyRound, Lock, Mail, Send, ShieldCheck, Trash2, X } from 'lucide-react';

const CV_REQUESTS_STORAGE_KEY = 'mizpah_cv_requests_v1';

function readStoredRequests() {
  try {
    const parsed = JSON.parse(localStorage.getItem(CV_REQUESTS_STORAGE_KEY));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeStoredRequests(list) {
  try {
    localStorage.setItem(CV_REQUESTS_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage quota errors
  }
}

export default function CvRequestModal({
  open,
  onClose,
  profile,
  approvedEmails = [],
  approvedCodes = [],
  isProfessor = false,
  onUpdateApproval,
}) {
  const [requests, setRequests] = useState(readStoredRequests);
  const [form, setForm] = useState({ name: '', email: '', institution: '', purpose: '' });
  const [submittedNotice, setSubmittedNotice] = useState('');
  const [unlockInput, setUnlockInput] = useState('');
  const [unlockStatus, setUnlockStatus] = useState({ checked: false, approved: false, message: '' });
  const [newApproveEmail, setNewApproveEmail] = useState('');
  const [newApproveCode, setNewApproveCode] = useState('');

  useEffect(() => {
    if (open) {
      setRequests(readStoredRequests());
      setSubmittedNotice('');
      setUnlockStatus({ checked: false, approved: false, message: '' });
    }
  }, [open]);

  if (!open) return null;

  const normalizedApprovedEmails = new Set(
    (approvedEmails || []).map((e) => String(e).trim().toLowerCase()).filter(Boolean)
  );
  const normalizedApprovedCodes = new Set(
    (approvedCodes || []).map((c) => String(c).trim().toUpperCase()).filter(Boolean)
  );

  const handleRequestSubmit = (e) => {
    e.preventDefault();
    const emailClean = form.email.trim().toLowerCase();
    const entry = {
      id: `cvreq-${Date.now()}`,
      name: form.name.trim(),
      email: emailClean,
      institution: form.institution.trim(),
      purpose: form.purpose.trim(),
      createdAt: new Date().toISOString(),
    };
    const next = [entry, ...requests.filter((r) => r.email !== emailClean)];
    setRequests(next);
    writeStoredRequests(next);

    if (normalizedApprovedEmails.has(emailClean)) {
      setUnlockInput(emailClean);
      setUnlockStatus({
        checked: true,
        approved: true,
        message: 'Your email is already approved by Mizpah R. You can download the CV below.',
      });
    } else {
      setSubmittedNotice(
        `Request recorded for ${entry.name} (${entry.email}). Once Mizpah R accepts your request, enter your email or approval code below to unlock the CV download.`
      );
    }
    setForm({ name: '', email: '', institution: '', purpose: '' });
  };

  const handleCheckUnlock = (e) => {
    e.preventDefault();
    const val = unlockInput.trim();
    if (!val) return;
    const isApproved =
      normalizedApprovedEmails.has(val.toLowerCase()) ||
      normalizedApprovedCodes.has(val.toUpperCase());
    setUnlockStatus({
      checked: true,
      approved: isApproved,
      message: isApproved
        ? 'Access approved by Mizpah R! Click Download CV below.'
        : 'Pending acceptance. Your request has not been approved yet.',
    });
  };

  const handleApproveEmail = (email) => {
    const clean = String(email || '').trim().toLowerCase();
    if (!clean || !onUpdateApproval) return;
    const nextEmails = Array.from(new Set([...(approvedEmails || []), clean]));
    onUpdateApproval({ approvedCvEmails: nextEmails, approvedCvCodes: approvedCodes });
  };

  const handleRevokeEmail = (email) => {
    if (!onUpdateApproval) return;
    const clean = String(email || '').trim().toLowerCase();
    onUpdateApproval({
      approvedCvEmails: (approvedEmails || []).filter((e) => e.toLowerCase() !== clean),
      approvedCvCodes: approvedCodes,
    });
  };

  const handleAddCode = (e) => {
    e.preventDefault();
    const code = newApproveCode.trim().toUpperCase();
    if (!code || !onUpdateApproval) return;
    const nextCodes = Array.from(new Set([...(approvedCodes || []), code]));
    onUpdateApproval({ approvedCvEmails: approvedEmails, approvedCvCodes: nextCodes });
    setNewApproveCode('');
  };

  const handleRevokeCode = (code) => {
    if (!onUpdateApproval) return;
    onUpdateApproval({
      approvedCvEmails: approvedEmails,
      approvedCvCodes: (approvedCodes || []).filter((c) => c.toUpperCase() !== code.toUpperCase()),
    });
  };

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
                      handleApproveEmail(newApproveEmail);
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
                          onClick={() => handleRevokeEmail(em)}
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
                <form onSubmit={handleAddCode} className="flex gap-2">
                  <input
                    type="text"
                    value={newApproveCode}
                    onChange={(e) => setNewApproveCode(e.target.value)}
                    placeholder="e.g. MIZPAH2026"
                    className="w-full rounded-xl border border-white/20 bg-[#081026] px-3 py-2 text-xs uppercase text-white placeholder:text-slate-400"
                  />
                  <button
                    type="submit"
                    className="shrink-0 rounded-xl bg-amber-400 px-3 py-2 text-xs font-extrabold text-[#0f2043] hover:bg-amber-300 cursor-pointer"
                  >
                    Create
                  </button>
                </form>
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
                          onClick={() => handleRevokeCode(cd)}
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

            {/* Pending Browser Requests */}
            {requests.length > 0 && (
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4 space-y-2">
                <p className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
                  Submitted CV Requests ({requests.length})
                </p>
                <ul className="space-y-2">
                  {requests.map((req) => {
                    const accepted = normalizedApprovedEmails.has(req.email.toLowerCase());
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
                        </div>
                        {accepted ? (
                          <span className="rounded-full bg-emerald-500/20 px-3 py-1 font-bold text-emerald-300">
                            Accepted
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleApproveEmail(req.email)}
                            className="rounded-full bg-emerald-500 px-3 py-1 font-extrabold text-slate-950 hover:bg-emerald-400 cursor-pointer"
                          >
                            Accept Request
                          </button>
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
                  placeholder="Institution / Organization *"
                  className="rounded-xl border border-white/20 bg-[#081026] px-3 py-2 text-xs text-white placeholder:text-slate-400"
                />
                <input
                  type="text"
                  required
                  value={form.purpose}
                  onChange={(e) => setForm((f) => ({ ...f, purpose: e.target.value }))}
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
                  className="inline-flex items-center gap-1.5 rounded-full bg-amber-400 px-5 py-2 text-xs font-extrabold text-[#0f2043] hover:bg-amber-300 cursor-pointer"
                >
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Request CV Access</span>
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
                  Verify Acceptance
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
