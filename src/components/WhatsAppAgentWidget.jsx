import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ExternalLink, MessageCircle, Send, Sparkles, X } from 'lucide-react';

const QUICK_TOPICS = [
  { id: 'coaching', label: 'UGC-NET / SET Coaching' },
  { id: 'portal', label: 'Student Portal & Timetable' },
  { id: 'research', label: 'Research & Publications' },
  { id: 'cv', label: 'Request CV / Mentoring' },
];

function buildBotReply(input = '', profile = {}) {
  const q = input.toLowerCase();
  const role = profile.role || 'UGC Senior Research Fellow & 4× UGC-NET (incl. JRF, 99.35%ile)';
  const inst = profile.institution || 'Manonmaniam Sundaranar University, Tirunelveli';

  if (/net|set|coach|jrf|syllabus|paper\s*[12]|class|course/.test(q)) {
    return (
      `Mizpah R (${role}) mentors scholars for UGC-NET & SET English (Paper 1 & Paper 2).\n\n` +
      `Inside the Student Portal you get:\n` +
      `• 20, 50, 100 & 150-Mark Quizzes (all 6 NET formats)\n` +
      `• 150-Mark Diagnostic Pre-Test & 6-Month Progress Tracker\n` +
      `• Daily Study & Quiz Timetable + 3D Flashcards\n\n` +
      `Tap "Chat on WhatsApp" below to inquire about batch timings or 1:1 mentoring!`
    );
  }
  if (/portal|login|timetable|quiz|pre-?test|flashcard|lms|student/.test(q)) {
    return (
      `To access the Student Portal:\n` +
      `1. Click "Student Portal" in the top navigation bar.\n` +
      `2. Register or sign in with your email (Professor Mizpah R approves new student logins).\n` +
      `3. Check the Timetable tab for daily quizzes, materials, and flashcards.\n\n` +
      `Need login approval? Tap "Chat on WhatsApp" below with your name & email!`
    );
  }
  if (/research|publicat|paper|scopus|ugc|journal|book|chapter|routledge|phd/.test(q)) {
    return (
      `Mizpah R is a doctoral scholar at ${inst}, with Routledge (Scopus-indexed) and UGC-CARE publications focusing on South Tamil Nadu regional literatures, Postcolonialism, Ecocriticism, and ELT.\n\n` +
      `You can browse all Research Articles on the Portfolio & Blog pages, or message on WhatsApp for academic collaboration.`
    );
  }
  if (/cv|resume|mentor|contact|call|meet|appoint|fee|join/.test(q)) {
    return (
      `You can request Mizpah R's full Curriculum Vitae directly from the Portfolio page ("Request CV" button), or message directly on WhatsApp for 1:1 research mentoring and NET/SET coaching details.`
    );
  }
  return (
    `Thank you for reaching out to Mizpah R's Assistant! I can help with:\n` +
    `• UGC-NET & SET English Coaching\n` +
    `• Student Portal, Timetable & Pre-Test access\n` +
    `• Research & Publications\n` +
    `• CV Requests & 1:1 Mentoring\n\n` +
    `Ask a question or tap "Chat on WhatsApp" below to connect directly.`
  );
}

export default function WhatsAppAgentWidget({
  whatsappNumber = '',
  whatsappGreeting = '',
  enabled = true,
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
        'Hi! I am Mizpah R’s WhatsApp Assistant. Ask about UGC-NET/SET coaching, Student Portal, or Research — or continue directly on WhatsApp.',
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
      ? `Hello Mizpah R, I visited mizpah360.in and have a query: ${lastUserMsg}`
      : 'Hello Mizpah R, I visited mizpah360.in and would like to connect regarding UGC-NET / Research mentoring.'
  );
  const waUrl = cleanDigits ? `https://wa.me/${cleanDigits}?text=${waText}` : `https://wa.me/?text=${waText}`;

  return (
    <div className="no-print fixed bottom-4 right-4 z-40 flex flex-col items-end gap-3">
      <AnimatePresence>
        {open && (
          <motion.section
            aria-label="WhatsApp Assistant"
            initial={{ opacity: 0, y: 18, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.94 }}
            transition={{ duration: 0.2 }}
            className="flex w-[min(92vw,370px)] flex-col overflow-hidden rounded-3xl border border-emerald-200 bg-[#efeae2] shadow-2xl"
          >
            {/* WhatsApp-style Header */}
            <header className="flex items-center justify-between gap-3 bg-[#075e54] px-4 py-3 text-white">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#25d366] text-white shadow-xs">
                  <MessageCircle className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-extrabold">Mizpah R • Assistant</p>
                  <p className="flex items-center gap-1 text-[11px] text-emerald-100">
                    <Sparkles className="h-3 w-3" aria-hidden="true" />
                    <span>WhatsApp Agent Online</span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close WhatsApp assistant"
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
                    className={`max-w-[85%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 leading-relaxed shadow-xs ${
                      m.sender === 'user'
                        ? 'rounded-br-xs bg-[#d9fdd3] text-[#111b21] font-medium'
                        : 'rounded-bl-xs bg-white text-[#111b21]'
                    }`}
                  >
                    {m.text}
                  </div>
                </div>
              ))}

              {/* Quick Topic Chips */}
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

            {/* Continue on WhatsApp Handoff */}
            <div className="border-t border-black/10 bg-[#f0f2f5] px-3 pt-2.5 pb-1.5">
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center gap-1.5 rounded-full bg-[#25d366] px-4 py-2 text-xs font-extrabold text-[#062e18] shadow-xs hover:bg-[#20bd5a]"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                <span>Chat on WhatsApp</span>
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
                Ask Mizpah R’s WhatsApp assistant
              </label>
              <input
                id="wa-bot-input"
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Type a question..."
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

      {/* Floating WhatsApp Trigger Button */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={open ? 'Close WhatsApp Assistant' : 'Open WhatsApp Assistant'}
        className="flex h-14 items-center gap-2 rounded-full bg-[#25d366] px-4 text-sm font-extrabold text-[#062e18] shadow-xl ring-2 ring-white transition hover:scale-105 hover:bg-[#20bd5a] cursor-pointer"
      >
        <MessageCircle className="h-6 w-6 fill-current" aria-hidden="true" />
        <span className="hidden sm:inline">{open ? 'Close' : 'WhatsApp Bot'}</span>
      </button>
    </div>
  );
}
