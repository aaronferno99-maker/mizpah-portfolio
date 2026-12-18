import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Award, ExternalLink, MessageCircle, Send, Sparkles, X } from 'lucide-react';

const QUICK_TOPICS = [
  { id: 'why', label: 'Why Join Mizpah’s NET/SET?' },
  { id: 'mentoring', label: '1:1 PhD & Research Mentoring' },
  { id: 'portal', label: 'Enroll in Student Portal' },
  { id: 'pretest', label: '150M Pre-Test & Timetable' },
];

function buildBotReply(input = '', profile = {}) {
  const q = input.toLowerCase();
  const inst = profile.institution || 'Manonmaniam Sundaranar University, Tirunelveli';

  if (/why|coach|net|set|jrf|paper\s*[12]|class|course|batch|fee|join|enroll/.test(q)) {
    return (
      `Crack UGC-NET & SET English with a 4× UGC-NET (incl. JRF, 99.35%ile) Mentor!\n\n` +
      `Why Scholars Choose Mizpah R’s Academy:\n` +
      `• University Gold Medallist (B.A.) & First-Rank Holder (M.A.)\n` +
      `• Full Paper 1 & Paper 2 coverage across all 6 UGC-NET question formats\n` +
      `• 20, 50, 100 & 150-Mark Timed Quizzes + 3D Flashcards\n` +
      `• 150-Mark Diagnostic Pre-Test & 6-Month Growth Tracker (through June 2027)\n\n` +
      `Tap "Enroll / Chat on WhatsApp" below to reserve your seat or request batch details!`
    );
  }
  if (/mentor|phd|research|publicat|scopus|ugc|journal|book|chapter|routledge|cv|resume/.test(q)) {
    return (
      `Elevate Your Academic & Research Career with 1:1 Mentoring!\n\n` +
      `Mizpah R (UGC Senior Research Fellow, ${inst}) brings:\n` +
      `• Routledge (Scopus-indexed) & UGC-CARE listed publications\n` +
      `• 18+ Published Works & 22+ Forum Papers\n` +
      `• Guidance on Literature Reviews, Postcolonialism, Ecocriticism & ELT\n\n` +
      `Tap "Enroll / Chat on WhatsApp" below to book a 1:1 research mentoring session or request the full CV.`
    );
  }
  if (/portal|login|timetable|quiz|pre-?test|flashcard|lms|student|schedule/.test(q)) {
    return (
      `Inside the Mizpah360 Student Portal:\n` +
      `1. Daily Quiz Schedule (Timetable) with Paper 1 & Paper 2 resources.\n` +
      `2. 150-Mark Diagnostic Pre-Test that pinpoints your weak & upper-hand subjects.\n` +
      `3. Interactive 3D Flashcards ("Points to be Remembered") & Flipbooks.\n\n` +
      `Want instant portal approval? Tap "Enroll / Chat on WhatsApp" below and send your name & email!`
    );
  }
  return (
    `Welcome to Mizpah R’s Academic & UGC-NET Hub!\n\n` +
    `Led by a 4× UGC-NET (JRF, 99.35%ile) & Routledge-published scholar, we help aspirants achieve top ranks through:\n` +
    `• Structured Paper 1 & Paper 2 Coaching\n` +
    `• 150-Mark Diagnostic Pre-Test & 6-Month Tracking\n` +
    `• 1:1 PhD & Research Paper Mentoring\n\n` +
    `Pick a topic above or tap "Enroll / Chat on WhatsApp" to get started today!`
  );
}

export default function WhatsAppAgentWidget({
  whatsappNumber = '',
  whatsappGreeting = '',
  enabled = true,
  inLms = false,
  profile = {},
}) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState(() => [
    {
      id: 'welcome',
      sender: 'bot',
      text:
        whatsappGreeting ||
        'Welcome to Mizpah R’s Academic Hub! Mentored by a 4× UGC-NET (JRF, 99.35%ile) & Routledge-published scholar. How can I help you crack NET/SET or level up your research today?',
    },
  ]);

  const cleanDigits = useMemo(() => String(whatsappNumber || '').replace(/\D/g, ''), [whatsappNumber]);

  if (enabled === false) return null;

  const sendMessage = (text) => {
    const trimmed = String(text || '').trim();
    if (!trimmed) return;
    const reply = buildBotReply(trimmed, profile);
    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, sender: 'user', text: trimmed },
      { id: `b-${Date.now() + 1}`, sender: 'bot', text: reply },
    ]);
    setInput('');
  };

  const lastUserMsg = [...messages].reverse().find((m) => m.sender === 'user')?.text || '';
  const waText = encodeURIComponent(
    lastUserMsg
      ? `Hello Prof. Mizpah R, I am interested in your Academic / UGC-NET program on mizpah360.in (${lastUserMsg}). Please share enrollment & mentoring details.`
      : 'Hello Prof. Mizpah R, I visited mizpah360.in and would like to enroll in UGC-NET/SET coaching & 1:1 academic mentoring.'
  );
  const waUrl = cleanDigits ? `https://wa.me/${cleanDigits}?text=${waText}` : `https://wa.me/?text=${waText}`;

  return (
    <div
      className={`no-print fixed right-4 z-40 flex flex-col items-end gap-3 ${
        inLms ? 'bottom-20 lg:bottom-5' : 'bottom-4'
      }`}
    >
      <AnimatePresence>
        {open && (
          <motion.section
            aria-label="Mizpah Academic Advisor"
            initial={{ opacity: 0, y: 18, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.94 }}
            transition={{ duration: 0.2 }}
            className="flex w-[min(92vw,380px)] flex-col overflow-hidden rounded-3xl border border-emerald-200 bg-[#efeae2] shadow-2xl"
          >
            {/* Header */}
            <header className="flex items-center justify-between gap-3 bg-[#075e54] px-4 py-3 text-white">
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#25d366] text-[#062e18] shadow-xs">
                  <Award className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-extrabold">Mizpah R • Academic Advisor</p>
                  <p className="flex items-center gap-1 text-[11px] text-emerald-100">
                    <Sparkles className="h-3 w-3" aria-hidden="true" />
                    <span>4× UGC-NET (JRF) • Admissions &amp; Mentoring</span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close Academic Advisor"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </header>

            {/* Chat Messages */}
            <div className="max-h-72 space-y-2.5 overflow-y-auto p-3.5 text-xs">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[86%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 leading-relaxed shadow-xs ${
                      m.sender === 'user'
                        ? 'rounded-br-xs bg-[#d9fdd3] text-[#111b21] font-medium'
                        : 'rounded-bl-xs bg-white text-[#111b21]'
                    }`}
                  >
                    {m.text}
                  </div>
                </div>
              ))}

              {/* Quick Marketing Chips */}
              <div className="flex flex-wrap gap-1.5 pt-1">
                {QUICK_TOPICS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => sendMessage(t.label)}
                    className="rounded-full border border-emerald-300 bg-white/95 px-2.5 py-1 text-[11px] font-bold text-[#075e54] hover:bg-emerald-50 cursor-pointer"
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Primary Conversion CTA */}
            <div className="border-t border-black/10 bg-[#f0f2f5] px-3 pt-2.5 pb-1.5">
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center gap-1.5 rounded-full bg-[#25d366] px-4 py-2 text-xs font-extrabold text-[#062e18] shadow-xs hover:bg-[#20bd5a]"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                <span>Enroll / Chat on WhatsApp</span>
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            </div>

            {/* Input Form */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage(input);
              }}
              className="flex items-center gap-2 bg-[#f0f2f5] px-3 pb-3 pt-1"
            >
              <label htmlFor="wa-bot-input" className="visually-hidden">
                Ask Mizpah R’s Academic Advisor
              </label>
              <input
                id="wa-bot-input"
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about coaching, fees, portal..."
                className="min-h-9 flex-1 rounded-full border border-slate-200 bg-white px-3.5 text-xs text-slate-900 outline-none focus:border-emerald-600"
              />
              <button
                type="submit"
                aria-label="Send message"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#075e54] text-white hover:bg-[#064e46] cursor-pointer"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Floating Trigger */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={open ? 'Close Academic Advisor' : 'Open Academic Advisor'}
        className="flex h-14 items-center gap-2 rounded-full bg-[#25d366] px-4 text-sm font-extrabold text-[#062e18] shadow-xl ring-2 ring-white transition hover:scale-105 hover:bg-[#20bd5a] cursor-pointer"
      >
        <MessageCircle className="h-6 w-6 fill-current" aria-hidden="true" />
        <span className="hidden sm:inline">{open ? 'Close' : 'Academic Advisor'}</span>
      </button>
    </div>
  );
}
