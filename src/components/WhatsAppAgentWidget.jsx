import { useEffect, useMemo, useRef, useState } from 'react';
import { askDoubtTutor } from '../lms/lmsApi';
import { buildNotes, notesOnlyReply, searchNotes } from '../lms/doubtNotes';
import { AnimatePresence, motion } from 'framer-motion';
import { Award, EyeOff, ExternalLink, MessageCircle, Minus, Send, Sparkles, X } from 'lucide-react';

const MARKETING_TOPICS = [
  { id: 'why', label: 'Why Join Mizpah’s NET/SET?' },
  { id: 'mentoring', label: '1:1 PhD & Research Mentoring' },
  { id: 'portal', label: 'Enroll in Student Portal' },
  { id: 'pretest', label: '150M Pre-Test & Timetable' },
];

const TUTOR_STARTERS = {
  'Paper 1': [
    { id: 'expost', label: 'What is ex-post facto research?' },
    { id: 'pramana', label: 'Explain the six Pramanas' },
    { id: 'barriers', label: 'Types of communication barriers' },
    { id: 'ar', label: 'How do I solve Assertion-Reason?' },
  ],
  'Paper 2': [
    { id: 'essentialism', label: 'Explain Spivak’s strategic essentialism' },
    { id: 'thirdspace', label: 'What is Bhabha’s Third Space?' },
    { id: 'negcap', label: 'Keats’s negative capability' },
    { id: 'dhvani', label: 'What is dhvani theory?' },
  ],
};

function buildAdvisorReply(input = '', { profile = {} } = {}) {
  const q = input.toLowerCase();
  const inst = profile.institution || 'Manonmaniam Sundaranar University, Tirunelveli';

  // Marketing & Admissions responses
  if (/why|coach|net|set|jrf|paper\s*[12]|class|course|batch|fee|join|enroll/.test(q)) {
    return (
      `Crack UGC-NET & SET English with a 4× UGC-NET (incl. JRF, 99.35%ile) Mentor!\n\n` +
      `Why Scholars Choose Mizpah R’s Academy:\n` +
      `• University Gold Medallist (B.A.) & First-Rank Holder (M.A.)\n` +
      `• Full Paper 1 & Paper 2 coverage across all 6 UGC-NET question formats\n` +
      `• 20, 50, 100 & 150-Mark Timed Quizzes + 3D Flashcards\n` +
      `• 150-Mark Diagnostic Pre-Test & 6-Month Growth Tracker (through June 2027)\n\n` +
      `Tap "Enroll / Chat on WhatsApp" below to reserve your seat!`
    );
  }
  if (/mentor|phd|research|publicat|scopus|ugc|journal|book|chapter|routledge|cv|resume/.test(q)) {
    return (
      `Elevate Your Academic & Research Career with 1:1 Mentoring!\n\n` +
      `Mizpah R (UGC Senior Research Fellow, ${inst}) brings:\n` +
      `• Routledge (Scopus-indexed) & UGC-CARE listed publications\n` +
      `• 18+ Published Works & 22+ Forum Papers\n` +
      `• Guidance on Literature Reviews, Postcolonialism, Ecocriticism & ELT\n\n` +
      `Tap "Enroll / Chat on WhatsApp" below to book a 1:1 session or request the CV.`
    );
  }
  if (/portal|login|timetable|quiz|pre-?test|flashcard|lms|student|schedule/.test(q)) {
    return (
      `Inside the Mizpah360 Student Portal:\n` +
      `1. Daily Quiz Schedule (Timetable) with Paper 1 & Paper 2 resources.\n` +
      `2. 150-Mark Diagnostic Pre-Test that pinpoints your weak & upper-hand subjects.\n` +
      `3. Interactive 3D Flashcards ("Points to be Remembered") & Flipbooks.\n\n` +
      `Want instant portal approval? Tap "Enroll / Chat on WhatsApp" below!`
    );
  }

  return (
    `Welcome to Mizpah R’s Academic & UGC-NET Hub!\n\n` +
    `Led by a 4× UGC-NET (JRF, 99.35%ile) & Routledge-published scholar, we help aspirants achieve top ranks through:\n` +
    `• Structured Paper 1 & Paper 2 Coaching\n` +
    `• 150-Mark Diagnostic Pre-Test & 6-Month Tracking\n` +
    `• 1:1 PhD & Research Paper Mentoring\n\n` +
    `Pick a topic above or tap "Enroll / Chat on WhatsApp" to get started!`
  );
}

// Highlights key terms the tutor marks with **double asterisks**, and every year, so they stand out.
const TERM_SPLIT = /(\*\*[^*]+\*\*|\b(?:1[89]|20)\d{2}\b)/g;
function TutorText({ text }) {
  const parts = String(text || '').split(TERM_SPLIT);
  return parts.map((part, i) => {
    if (!part) return null;
    if (/^\*\*[^*]+\*\*$/.test(part)) {
      return (
        <mark key={i} className="rounded bg-amber-100 px-1 font-bold text-[#075e54]">
          {part.slice(2, -2)}
        </mark>
      );
    }
    if (/^(?:1[89]|20)\d{2}$/.test(part)) {
      return (
        <strong key={i} className="font-extrabold text-amber-800">
          {part}
        </strong>
      );
    }
    return <span key={i}>{part}</span>;
  });
}

function welcomeMessage(lmsUser, greeting) {
  return {
    id: 'welcome',
    sender: 'bot',
    text: lmsUser
      ? `Hi ${lmsUser.firstName || lmsUser.name || 'there'}! I'm your doubt tutor for Paper 1 and Paper 2 (English). Pick Paper 1 or Paper 2 above, then ask about any unit, theorist or text, or paste an MCQ with its options and I'll explain the answer.`
      : greeting ||
        'Welcome to Mizpah R’s Academic Hub! Mentored by a 4× UGC-NET (JRF, 99.35%ile) & Routledge-published scholar. How can I help you crack NET/SET or level up your research today?',
  };
}

export default function WhatsAppAgentWidget({
  whatsappNumber = '',
  whatsappGreeting = '',
  enabled = true,
  inLms = false,
  isAdmin = false,
  lmsUser = null,
  onDisableChatbot,
  profile = {},
  flashcards = [],
  contents = [],
}) {
  // Anyone signed in to the portal (students, and the professor to try it) gets the doubt tutor.
  const isTutor = Boolean(lmsUser);
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [paper, setPaper] = useState('Paper 1');
  const [left, setLeft] = useState(null);
  const [messages, setMessages] = useState(() => [welcomeMessage(lmsUser, whatsappGreeting)]);
  const listRef = useRef(null);

  // Start a fresh chat when someone signs in or out, so one account never sees another's doubts.
  const userKey = lmsUser?.id || '';
  useEffect(() => {
    setMessages([welcomeMessage(lmsUser, whatsappGreeting)]);
    setLeft(null);
  }, [userKey]);

  // Show the start of the newest message, so a long answer is read from its first line.
  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    const all = el.querySelectorAll('[data-msg]');
    const last = all[all.length - 1];
    el.scrollTop = busy || !last ? el.scrollHeight : Math.max(0, last.offsetTop - el.offsetTop - 8);
  }, [messages, busy, open]);

  const notes = useMemo(
    () => (isTutor ? buildNotes({ flashcards, contents }, { includeDrafts: lmsUser?.role === 'instructor' }) : []),
    [isTutor, flashcards, contents, lmsUser?.role]
  );

  const dragMovedRef = useRef(false);
  const cleanDigits = useMemo(() => String(whatsappNumber || '').replace(/\D/g, ''), [whatsappNumber]);

  // "Show WhatsApp Bot" only hides the visitor chat; signed-in students always keep the doubt tutor.
  if (enabled === false && !isTutor) return null;

  const quickTopics = isTutor ? TUTOR_STARTERS[paper] : MARKETING_TOPICS;

  const sendMessage = async (text) => {
    const trimmed = String(text || '').trim();
    if (!trimmed || busy) return;
    const userMsg = { id: `u-${Date.now()}`, sender: 'user', text: trimmed };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');

    if (!isTutor) {
      const reply = buildAdvisorReply(trimmed, { profile });
      setMessages((prev) => [...prev, { id: `b-${Date.now()}`, sender: 'bot', text: reply }]);
      return;
    }

    const paperNotes = notes.filter((n) => n.kind.startsWith(paper));
    const matches = searchNotes(paperNotes, trimmed).concat(searchNotes(notes, trimmed)).filter(
      (n, i, all) => all.findIndex((m) => m.id === n.id) === i
    ).slice(0, 4);
    const history = messages
      .filter((m) => m.id !== 'welcome' && !m.fromNotes)
      .slice(-6)
      .map((m) => ({ role: m.sender === 'user' ? 'user' : 'model', text: m.text }));
    setBusy(true);
    const result = await askDoubtTutor({
      question: `(${paper} doubt) ${trimmed}`,
      history,
      notes: matches.map(({ kind, title, text: noteText }) => ({ kind, title, text: noteText })),
    });
    setBusy(false);
    if (typeof result?.left === 'number') setLeft(result.left);
    if (result?.fallback === 'limit') setLeft(0);

    const answer = result?.answer
      ? { text: result.answer, fromNotes: false }
      : { text: notesOnlyReply(trimmed, matches, result?.fallback === 'limit' ? 'limit' : 'offline'), fromNotes: true };
    setMessages((prev) => [...prev, { id: `b-${Date.now()}`, sender: 'bot', ...answer }]);
  };

  const lastUserMsg = [...messages].reverse().find((m) => m.sender === 'user')?.text || '';
  const waText = encodeURIComponent(
    lastUserMsg
      ? `Hello Prof. Mizpah R, ${isTutor ? `(${lmsUser.name || lmsUser.email}) I have a doubt: ` : 'I am interested in your Academic / UGC-NET program on mizpah360.in: '}${lastUserMsg}`
      : 'Hello Prof. Mizpah R, I visited mizpah360.in and would like to enroll in UGC-NET/SET coaching & 1:1 academic mentoring.'
  );
  const waUrl = cleanDigits ? `https://wa.me/${cleanDigits}?text=${waText}` : `https://wa.me/?text=${waText}`;

  return (
    <motion.div
      drag
      dragMomentum={false}
      onDragStart={() => {
        dragMovedRef.current = true;
      }}
      onDragEnd={() => {
        setTimeout(() => {
          dragMovedRef.current = false;
        }, 120);
      }}
      className={`no-print fixed right-4 z-40 flex flex-col items-end gap-3 touch-none ${
        inLms ? 'bottom-20 lg:bottom-5' : 'bottom-4'
      }`}
    >
      <AnimatePresence>
        {open && (
          <motion.section
            aria-label={isTutor ? 'Doubt tutor' : 'Mizpah Academic Advisor'}
            initial={{ opacity: 0, y: 18, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.94 }}
            transition={{ duration: 0.2 }}
            onPointerDownCapture={(e) => e.stopPropagation()}
            className="flex w-[min(94vw,440px)] flex-col overflow-hidden rounded-3xl border border-emerald-200 bg-[#efeae2] shadow-2xl"
          >
            {/* Header (also serves as drag handle) */}
            <header className="flex cursor-grab items-center justify-between gap-2 bg-[#075e54] px-4 py-3 text-white active:cursor-grabbing">
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#25d366] text-[#062e18] shadow-xs">
                  <Award className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-extrabold">
                    {isTutor ? 'Doubt Tutor' : 'Mizpah R • Academic Advisor'}
                  </p>
                  <p className="flex items-center gap-1 text-[11px] text-emerald-100">
                    <Sparkles className="h-3 w-3" aria-hidden="true" />
                    <span>
                      {isTutor ? 'NET & SET Paper 1 & 2' : '4× UGC-NET (JRF) • Drag to Move'}
                    </span>
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                {isAdmin && onDisableChatbot && !isTutor && (
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      onDisableChatbot();
                    }}
                    title="Hide the visitor chat from the website (students keep the doubt tutor; turn it back on in Edit Portfolio)"
                    aria-label="Remove Chatbot"
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-rose-500/80 text-white hover:bg-rose-600 cursor-pointer"
                  >
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  title="Minimize to Icon"
                  aria-label="Minimize Chatbot"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 cursor-pointer"
                >
                  <Minus className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close Chatbot"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </header>

            {isTutor && (
              <div role="group" aria-label="Which paper is your doubt from?" className="grid grid-cols-2 gap-1 bg-[#064e46] px-3 pb-2.5">
                {['Paper 1', 'Paper 2'].map((p) => (
                  <button
                    key={p}
                    type="button"
                    aria-pressed={paper === p}
                    onClick={() => setPaper(p)}
                    className={`rounded-full py-1.5 text-xs font-extrabold cursor-pointer transition ${
                      paper === p ? 'bg-white text-[#075e54]' : 'bg-white/10 text-emerald-50 hover:bg-white/20'
                    }`}
                  >
                    {p === 'Paper 1' ? 'Paper 1 · General' : 'Paper 2 · English'}
                  </button>
                ))}
              </div>
            )}

            {/* Chat Messages */}
            <div ref={listRef} aria-live="polite" className="max-h-[min(26rem,calc(100dvh-22rem))] min-h-40 space-y-2.5 overflow-y-auto p-3.5 text-[13.5px] sm:text-sm">
              {messages.map((m) => (
                <div
                  key={m.id}
                  data-msg
                  className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[90%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 leading-relaxed shadow-xs ${
                      m.sender === 'user'
                        ? 'rounded-br-xs bg-[#d9fdd3] text-[#111b21] font-medium'
                        : 'rounded-bl-xs bg-white text-[#111b21]'
                    }`}
                  >
                    {m.sender === 'bot' && isTutor && !m.fromNotes ? <TutorText text={m.text} /> : m.text}
                  </div>
                </div>
              ))}

              {busy && (
                <div className="flex justify-start">
                  <div className="rounded-2xl rounded-bl-xs bg-white px-3.5 py-2.5 text-slate-500 shadow-xs">Thinking…</div>
                </div>
              )}

              {/* Quick Chips, until the first question */}
              {!isTutor && messages.length === 1 && <div className="flex flex-wrap gap-1.5 pt-1">
                {quickTopics.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => sendMessage(t.label)}
                    disabled={busy}
                    className="rounded-full border border-emerald-300 bg-white/95 px-2.5 py-1 text-[11px] font-bold text-[#075e54] hover:bg-emerald-50 cursor-pointer"
                  >
                    {t.label}
                  </button>
                ))}
              </div>}
            </div>

            {isTutor && (
              <div className="flex gap-1.5 overflow-x-auto border-t border-black/10 bg-[#f0f2f5] px-3 pt-2 pb-0.5 [scrollbar-width:none]">
                {quickTopics.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => sendMessage(t.label)}
                    disabled={busy}
                    className="shrink-0 rounded-full border border-emerald-300 bg-white px-2.5 py-1 text-[11px] font-bold whitespace-nowrap text-[#075e54] hover:bg-emerald-50 cursor-pointer disabled:opacity-50"
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            )}

            {isTutor && (
              <p className="bg-[#f0f2f5] px-3.5 pt-1.5 text-[10.5px] leading-snug text-slate-600">
                AI answers can be wrong, so check important facts with Prof. Mizpah. Please don’t type personal details.
                {typeof left === 'number' && (left > 0 ? ` ${left} AI questions left today.` : ' AI questions are used up for today.')}
              </p>
            )}

            {/* Primary WhatsApp Handoff */}
            <div className={`bg-[#f0f2f5] px-3 pt-2.5 pb-1.5 ${isTutor ? '' : 'border-t border-black/10'}`}>
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center gap-1.5 rounded-full bg-[#25d366] px-4 py-2 text-xs font-extrabold text-[#062e18] shadow-xs hover:bg-[#20bd5a]"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                <span>{isTutor ? 'Ask Prof. Mizpah on WhatsApp' : 'Enroll / Chat on WhatsApp'}</span>
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            </div>

            {/* Input Form */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage(input);
              }}
              className="flex items-end gap-2 bg-[#f0f2f5] px-3 pb-3 pt-1"
            >
              <label htmlFor="wa-bot-input" className="visually-hidden">
                {isTutor ? 'Ask the doubt tutor' : 'Ask the advisor'}
              </label>
              <textarea
                id="wa-bot-input"
                rows={isTutor && input.includes('\n') ? 3 : 1}
                value={input}
                maxLength={isTutor ? 1500 : 300}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    sendMessage(input);
                  }
                }}
                placeholder={isTutor ? 'Ask a doubt or paste an MCQ…' : 'Ask about coaching, fees, portal...'}
                className="min-h-9 flex-1 resize-none rounded-2xl border border-slate-200 bg-white px-3.5 py-2 text-xs leading-snug text-slate-900 outline-none focus:border-emerald-600"
              />
              <button
                type="submit"
                disabled={busy}
                aria-label="Send message"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#075e54] text-white hover:bg-[#064e46] cursor-pointer disabled:opacity-50"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Icon-Only Draggable Trigger Button */}
      <button
        type="button"
        onClick={() => {
          if (dragMovedRef.current) return;
          setOpen((o) => !o);
        }}
        aria-expanded={open}
        aria-label={open ? 'Minimize Chatbot' : 'Open AI & WhatsApp Chatbot (drag to move)'}
        title="Click to open • Drag to move anywhere"
        className="flex h-12 w-12 items-center justify-center rounded-full bg-[#25d366] sm:h-14 sm:w-14 text-[#062e18] shadow-xl ring-2 ring-white transition hover:scale-105 hover:bg-[#20bd5a] cursor-grab active:cursor-grabbing"
      >
        {open ? (
          <Minus className="h-6 w-6" aria-hidden="true" />
        ) : (
          <MessageCircle className="h-6 w-6 fill-current sm:h-7 sm:w-7" aria-hidden="true" />
        )}
      </button>
    </motion.div>
  );
}
