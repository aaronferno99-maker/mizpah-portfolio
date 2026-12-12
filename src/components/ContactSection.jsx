import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  CheckCircle2,
  Edit3,
  ExternalLink,
  Mail,
  MapPin,
  Phone,
  Send,
  UserCheck,
} from 'lucide-react';
import { profile as defaultProfile, references as defaultReferences } from '../data/cvData';

export default function ContactSection({ data, onEditSection }) {
  const profile = data?.profile || defaultProfile;
  const references = data?.references || defaultReferences;
  const formRef = useRef(null);
  const announcerRef = useRef(null);
  const announceTimerRef = useRef(null);
  const flaggedRef = useRef(new WeakSet());
  const announcedRef = useRef(new WeakSet());

  const [submittedData, setSubmittedData] = useState(null);

  useEffect(() => {
    const form = formRef.current;
    if (!form) return undefined;

    const linkError = (el, shown) => {
      const errorId = el.dataset.error;
      if (!errorId) return;
      const ids = (el.getAttribute('aria-describedby') || '')
        .split(/\s+/)
        .filter((id) => id && id !== errorId);
      if (shown) ids.push(errorId);
      if (ids.length) el.setAttribute('aria-describedby', ids.join(' '));
      else el.removeAttribute('aria-describedby');
    };

    const announceError = (el) => {
      const error = document.getElementById(el.dataset.error);
      const announcer = announcerRef.current;
      if (!error || !announcer) return;
      const label = el.labels?.[0]?.textContent?.replace('*', '').trim() || '';
      clearTimeout(announceTimerRef.current);
      announcer.textContent = '';
      announceTimerRef.current = setTimeout(() => {
        announcer.textContent = `${label ? `${label}: ` : ''}${error.textContent.trim()}`;
      }, 400);
    };

    const supportsUserInvalid =
      typeof CSS !== 'undefined' && CSS.supports('selector(:user-invalid)');

    const syncAria = (el, announce = false, fromEvent = null) => {
      if (!el?.matches?.('input, textarea, select')) return;

      let invalid = false;
      if (supportsUserInvalid) {
        invalid = el.matches(':user-invalid') || (flaggedRef.current.has(el) && !el.validity.valid);
      } else if (fromEvent === 'invalid' || flaggedRef.current.has(el)) {
        invalid = !el.validity.valid;
      }
      if (flaggedRef.current.has(el)) {
        el.classList.toggle('user-invalid-fallback', invalid);
        el.classList.toggle('user-valid-fallback', !invalid);
      }

      if (invalid) {
        if (announce && !announcedRef.current.has(el)) {
          announceError(el);
          announcedRef.current.add(el);
        }
        el.setAttribute('aria-invalid', 'true');
        linkError(el, true);
        flaggedRef.current.add(el);
      } else {
        el.setAttribute('aria-invalid', 'false');
        linkError(el, false);
        flaggedRef.current.delete(el);
        announcedRef.current.delete(el);
      }
    };

    form.querySelectorAll('input, textarea, select').forEach((el) => {
      el.setAttribute('aria-invalid', 'false');
    });

    const onBlur = (e) => {
      if (e.target.value !== '' || flaggedRef.current.has(e.target)) {
        flaggedRef.current.add(e.target);
        syncAria(e.target, true, 'blur');
      }
    };
    const onInput = (e) => {
      if (e.target.hasAttribute('aria-invalid')) {
        syncAria(e.target, false, 'input');
      }
    };
    const onInvalid = (e) => {
      announcedRef.current.add(e.target);
      flaggedRef.current.add(e.target);
      syncAria(e.target, false, 'invalid');
    };

    form.addEventListener('blur', onBlur, true);
    form.addEventListener('input', onInput);
    form.addEventListener('invalid', onInvalid, true);

    return () => {
      clearTimeout(announceTimerRef.current);
      form.removeEventListener('blur', onBlur, true);
      form.removeEventListener('input', onInput);
      form.removeEventListener('invalid', onInvalid, true);
    };
  }, []);

  const handleSubmit = (event) => {
    event.preventDefault();
    const form = formRef.current;
    if (!form) return;

    if (!form.checkValidity()) {
      const invalidControls = Array.from(form.querySelectorAll('input, textarea, select')).filter(
        (el) => !el.validity.valid
      );
      invalidControls.forEach((el) => {
        flaggedRef.current.add(el);
        el.classList.add('user-invalid-fallback');
        el.setAttribute('aria-invalid', 'true');
        const errorId = el.dataset.error;
        if (errorId) {
          const ids = (el.getAttribute('aria-describedby') || '')
            .split(/\s+/)
            .filter((id) => id && id !== errorId);
          ids.push(errorId);
          el.setAttribute('aria-describedby', ids.join(' '));
        }
      });
      if (invalidControls[0]) invalidControls[0].focus();
      return;
    }

    const data = new FormData(form);
    const payload = {
      name: String(data.get('name') || ''),
      email: String(data.get('email') || ''),
      subject: String(data.get('subject') || ''),
      message: String(data.get('message') || ''),
    };
    setSubmittedData(payload);
    if (announcerRef.current) {
      announcerRef.current.textContent =
        'Inquiry prepared. Use the Open Email Draft link to send directly to Mizpah R.';
    }
    form.reset();
    form.querySelectorAll('input, textarea').forEach((el) => {
      el.setAttribute('aria-invalid', 'false');
      el.classList.remove('user-invalid-fallback', 'user-valid-fallback');
    });
  };

  const mailtoHref = submittedData
    ? `mailto:${profile.email}?subject=${encodeURIComponent(
        submittedData.subject || `Academic Inquiry from ${submittedData.name}`
      )}&body=${encodeURIComponent(
        `From: ${submittedData.name} (${submittedData.email})\n\n${submittedData.message}`
      )}`
    : `mailto:${profile.email}`;

  return (
    <section
      id="contact"
      tabIndex={-1}
      className="border-t py-16 sm:py-24"
      style={{ borderColor: 'var(--border-subtle)' }}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Academic References */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.4 }}
          className="mb-16"
        >
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p
                className="font-mono text-xs font-bold uppercase tracking-widest"
                style={{ color: 'var(--accent-strong)' }}
              >
                Academic Referees
              </p>
              <h2 className="fluid-section-title mt-2 font-extrabold tracking-tight">
                References &amp; Direct Contact
              </h2>
            </div>

            {onEditSection && (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onEditSection('references')}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold cursor-pointer"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    border: '1px solid var(--accent-border)',
                    color: 'var(--accent-strong)',
                  }}
                >
                  <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Edit References</span>
                </button>
                <button
                  type="button"
                  onClick={() => onEditSection('socialLinks')}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold cursor-pointer"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    border: '1px solid var(--border-strong)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <Edit3 className="h-3.5 w-3.5" style={{ color: 'var(--accent-strong)' }} aria-hidden="true" />
                  <span>Edit Social Links</span>
                </button>
              </div>
            )}
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {references.map((refItem) => (
              <article
                key={refItem.email}
                className="glass-card rounded-2xl p-5"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <span
                  className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-bold uppercase tracking-wider"
                  style={{
                    backgroundColor: 'var(--accent-soft)',
                    color: 'var(--accent-strong)',
                  }}
                >
                  <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  {refItem.role}
                </span>
                <h3 className="mt-2.5 text-lg font-bold">
                  {refItem.name}{' '}
                  <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                    ({refItem.credentials})
                  </span>
                </h3>
                <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
                  {refItem.designation}
                </p>
                <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                  {refItem.institution}
                </p>
                <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs font-medium">
                  <a
                    href={`tel:${refItem.mobile.replace(/\s+/g, '')}`}
                    className="underline decoration-dotted underline-offset-4"
                    style={{ color: 'var(--accent-cyan)' }}
                  >
                    {refItem.mobile}
                  </a>
                  <a
                    href={`mailto:${refItem.email}`}
                    className="underline decoration-dotted underline-offset-4"
                    style={{ color: 'var(--accent-strong)' }}
                  >
                    {refItem.email}
                  </a>
                </div>
              </article>
            ))}
          </div>
        </motion.div>

        {/* Contact Grid: Direct Details + Accessible Inquiry Form */}
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-5">
            <div
              className="glass-card rounded-3xl p-6 sm:p-8"
              style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <h3 className="font-serif text-2xl font-bold">Reach Out</h3>
              <p className="mt-2 text-sm" style={{ color: 'var(--text-secondary)' }}>
                Available for academic collaborations, conference invitations, guest lectures,
                editorial peer review, and teaching appointments.
              </p>

              <dl className="mt-6 space-y-4 text-sm">
                <div className="flex items-start gap-3">
                  <Mail
                    className="mt-0.5 h-5 w-5 shrink-0"
                    style={{ color: 'var(--accent-strong)' }}
                    aria-hidden="true"
                  />
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                      Email
                    </dt>
                    <dd>
                      <a
                        href={`mailto:${profile.email}`}
                        className="font-semibold underline decoration-dotted underline-offset-4"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {profile.email}
                      </a>
                    </dd>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Phone
                    className="mt-0.5 h-5 w-5 shrink-0"
                    style={{ color: 'var(--accent-cyan)' }}
                    aria-hidden="true"
                  />
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                      Mobile
                    </dt>
                    <dd>
                      <a
                        href={`tel:${profile.mobile.replace(/\s+/g, '')}`}
                        className="font-mono font-semibold"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {profile.mobile}
                      </a>
                    </dd>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <MapPin
                    className="mt-0.5 h-5 w-5 shrink-0"
                    style={{ color: 'var(--accent-strong)' }}
                    aria-hidden="true"
                  />
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                      Address &amp; Languages
                    </dt>
                    <dd style={{ color: 'var(--text-secondary)' }}>
                      {profile.address}
                      <span className="mt-1 block text-xs" style={{ color: 'var(--text-muted)' }}>
                        Languages: {profile.languages.join(', ')} • Nationality: {profile.nationality}
                      </span>
                    </dd>
                  </div>
                </div>
              </dl>

              {/* Live Social Media & Academic Profile Links */}
              <div className="mt-6 border-t pt-5" style={{ borderColor: 'var(--border-subtle)' }}>
                <div className="mb-3 flex items-center justify-between gap-2">
                  <p className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                    Live Social &amp; Academic Links
                  </p>
                  {onEditSection && (
                    <button
                      type="button"
                      onClick={() => onEditSection('socialLinks')}
                      className="text-xs font-bold underline decoration-dotted cursor-pointer"
                      style={{ color: 'var(--accent-strong)' }}
                    >
                      Edit Links
                    </button>
                  )}
                </div>
                <ul className="flex flex-wrap gap-2" role="list">
                  {(profile.academicProfiles || []).map((linkItem) => (
                    <li key={`${linkItem.label}-${linkItem.url}`}>
                      <a
                        href={linkItem.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold no-underline"
                        style={{
                          backgroundColor: 'var(--bg-elevated)',
                          border: '1px solid var(--border-subtle)',
                          color: 'var(--text-primary)',
                        }}
                      >
                        <span>{linkItem.label}</span>
                        <ExternalLink className="h-3 w-3 opacity-75" aria-hidden="true" />
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div
              className="glass-card rounded-3xl p-6 sm:p-8"
              style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <h3 id="contact-form-heading" className="font-serif text-2xl font-bold">
                Send an Academic Inquiry
              </h3>

              {/* Single polite live region for form announcements */}
              <div ref={announcerRef} aria-live="polite" className="visually-hidden" />

              {submittedData && (
                <div
                  role="status"
                  className="mt-5 rounded-2xl p-4"
                  style={{
                    backgroundColor: 'var(--success-bg)',
                    border: '1px solid var(--success)',
                  }}
                >
                  <div className="flex items-start gap-3">
                    <CheckCircle2
                      className="mt-0.5 h-5 w-5 shrink-0"
                      style={{ color: 'var(--success)' }}
                      aria-hidden="true"
                    />
                    <div className="space-y-2 text-sm">
                      <p className="font-bold">
                        Message draft prepared for {submittedData.name}
                      </p>
                      <p style={{ color: 'var(--text-secondary)' }}>
                        This static portfolio opens your email client to send directly to{' '}
                        <span className="font-mono">{profile.email}</span>.
                      </p>
                      <a
                        href={mailtoHref}
                        className="inline-flex min-h-10 items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold text-white no-underline"
                        style={{
                          background: 'linear-gradient(135deg, #4f46e5 0%, #0284c7 100%)',
                        }}
                      >
                        <Mail className="h-4 w-4" aria-hidden="true" />
                        Open Email Draft
                      </a>
                    </div>
                  </div>
                </div>
              )}

              <form
                ref={formRef}
                aria-labelledby="contact-form-heading"
                onSubmit={handleSubmit}
                noValidate
                className="mt-6 space-y-5"
              >
                <div>
                  <label htmlFor="contact-name" className="block text-sm font-semibold">
                    Full Name <span aria-hidden="true">*</span>
                  </label>
                  <span id="contact-name-hint" className="mt-0.5 mb-1.5 block text-xs" style={{ color: 'var(--text-muted)' }}>
                    Enter your name or academic title.
                  </span>
                  <input
                    id="contact-name"
                    name="name"
                    type="text"
                    required
                    minLength={2}
                    autoComplete="name"
                    aria-describedby="contact-name-hint"
                    data-error="contact-name-error"
                    className="field-control"
                  />
                  <div id="contact-name-error" className="field-error-msg">
                    <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Please enter your full name (at least 2 characters).</span>
                  </div>
                </div>

                <div>
                  <label htmlFor="contact-email" className="block text-sm font-semibold">
                    Email Address <span aria-hidden="true">*</span>
                  </label>
                  <span id="contact-email-hint" className="mt-0.5 mb-1.5 block text-xs" style={{ color: 'var(--text-muted)' }}>
                    Format: you@university.edu
                  </span>
                  <input
                    id="contact-email"
                    name="email"
                    type="email"
                    required
                    autoComplete="email"
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    aria-describedby="contact-email-hint"
                    data-error="contact-email-error"
                    className="field-control"
                  />
                  <div id="contact-email-error" className="field-error-msg">
                    <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Enter an email address in the format you@example.com.</span>
                  </div>
                </div>

                <div>
                  <label htmlFor="contact-subject" className="block text-sm font-semibold">
                    Subject <span aria-hidden="true">*</span>
                  </label>
                  <span id="contact-subject-hint" className="mt-0.5 mb-1.5 block text-xs" style={{ color: 'var(--text-muted)' }}>
                    e.g., Invited Lecture, Research Collaboration, or Teaching Opportunity
                  </span>
                  <input
                    id="contact-subject"
                    name="subject"
                    type="text"
                    required
                    minLength={3}
                    aria-describedby="contact-subject-hint"
                    data-error="contact-subject-error"
                    className="field-control"
                  />
                  <div id="contact-subject-error" className="field-error-msg">
                    <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Please provide a brief subject line (at least 3 characters).</span>
                  </div>
                </div>

                <div>
                  <label htmlFor="contact-message" className="block text-sm font-semibold">
                    Message <span aria-hidden="true">*</span>
                  </label>
                  <span id="contact-message-hint" className="mt-0.5 mb-1.5 block text-xs" style={{ color: 'var(--text-muted)' }}>
                    Include relevant dates, institution, or details.
                  </span>
                  <textarea
                    id="contact-message"
                    name="message"
                    rows={4}
                    required
                    minLength={10}
                    aria-describedby="contact-message-hint"
                    data-error="contact-message-error"
                    className="field-control"
                  />
                  <div id="contact-message-error" className="field-error-msg">
                    <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Please write a message of at least 10 characters.</span>
                  </div>
                </div>

                <button
                  type="submit"
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-7 py-3 text-sm font-bold text-white shadow-lg transition-transform hover:scale-[1.02] cursor-pointer"
                  style={{
                    backgroundColor: '#ff7a00',
                    boxShadow: '0 10px 24px rgb(255 122 0 / 0.35)',
                  }}
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                  <span>Prepare Inquiry Email</span>
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
