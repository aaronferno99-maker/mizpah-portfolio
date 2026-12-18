import { useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Award, EyeOff, ExternalLink, MessageCircle, Minus, Send, Sparkles, X } from 'lucide-react';

const MARKETING_TOPICS = [
  { id: 'why', label: 'Why Join Mizpah’s NET/SET?' },
  { id: 'mentoring', label: '1:1 PhD & Research Mentoring' },
  { id: 'portal', label: 'Enroll in Student Portal' },
  { id: 'pretest', label: '150M Pre-Test & Timetable' },
];

const STUDENT_DOUBT_TOPICS = [
  { id: 'ar', label: 'How to solve Assertion-Reason?' },
  { id: 'theory', label: 'Explain Strategic Essentialism / Third Space' },
  { id: 'p1', label: 'Paper 1 Research Design doubts' },
  { id: 'quiz', label: 'Clarify Quiz & Pre-Test answers' },
];

function buildAiAgentReply(input = '', { profile = {}, student = null } = {}) {
  const q = input.toLowerCase();
  const inst = profile.institution || 'Manonmaniam Sundaranar University, Tirunelveli';

  // Registered Student Doubt-Clearing & Academic AI Tutor responses
  if (/assertion|reason|statement\s*(i|ii|1|2)/.test(q)) {
    return (
      `AI Tutor Tip — Assertion (A) & Reason (R):\n` +
      `1. Read (A) alone and check if it is factually true.\n` +
      `2. Read (R) alone and check if it is factually true.\n` +
      `3. If both are true, insert "BECAUSE" between (A) and (R). Only choose Option A if (R) directly causes or explains (A).\n\n` +
      `Want me to check a specific question? Paste the question text here!`
    );
  }
  if (/strategic essentialism|spivak|third space|bhabha|said|orientalism|derrida|deconstruction|foucault|postcolonial/.test(q)) {
    return (
      `AI Tutor — Literary Theory Clarification:\n` +
      `• Strategic Essentialism (Gayatri Spivak, 1987): Marginalized groups temporarily adopt a unified identity for political solidarity while acknowledging internal differences.\n` +
      `• Third Space (Homi K. Bhabha, The Location of Culture, 1994): The ambivalent hybrid zone where colonial authority and indigenous culture negotiate new meanings.\n` +
      `• Orientalism (Edward Said, 1978): How Western scholarship constructed the "Orient" as an exotic Other.\n\n` +
      `Ask about any theorist, text, or year and I will clarify it!`
    );
  }
  if (/ex-?post facto|sampling|bloom|taxonomy|swayam|ict|research design|hypothesis|reliability|validity/.test(q)) {
    return (
      `AI Tutor — Paper 1 Teaching & Research Aptitude:\n` +
      `• Ex-Post Facto Research: Studies cause-and-effect AFTER the event occurred (no variable manipulation).\n` +
      `• Bloom’s Revised Taxonomy (lowest → highest): Remembering → Understanding → Applying → Analyzing → Evaluating → Creating.\n` +
      `• Reliability = consistency of measurement; Validity = whether it measures what it claims to measure.\n\n` +
      `Paste any Paper 1 doubt or MCQ and I will break down the answer!`
    );
  }
  if (/chronolog|match|order|tamil|karisal|ponneelan|madhaviah|elt|intelligibility|chaucer|eliot|waste land/.test(q)) {
    return (
      `AI Tutor — Paper 2 Literature & ELT Clarification:\n` +
      `• Karisal Realism: Ponneelan’s "Karisal" depicts black-soil agrarian life in South Tamil Nadu.\n` +
      `• A. Madhaviah’s "Padmavati Charitram" (1898): Milestone in early Tamil social reform fiction.\n` +
      `• ELT Intelligibility: Prioritizes mutual understanding across World Englishes rather than strict RP imitation.\n\n` +
      `Share the exact MCQ options if you want step-by-step elimination!`
    );
  }
  if (/doubt|clarify|explain|answer|why is|option|mcq|wrong|correct/.test(q)) {
    return (
      `I am ready to clarify your doubt${student?.name ? `, ${student.name.split(' ')[0]}` : ''}!\n\n` +
      `Paste the exact Question + Options (or topic name like Literary Theory, Research Aptitude, Indian Writing, or ELT) and I will explain:\n` +
      `1. Why the correct option is right\n` +
      `2. Why the distractors are incorrect\n` +
      `3. Key dates/theorists to remember for UGC-NET.`
    );
  }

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

  if (student) {
    return (
      `Hi ${student.name || 'Scholar'}! As your AI Doubt-Clearing Agent, I can explain any Paper 1 or Paper 2 concept, Assertion-Reason logic, or quiz answer.\n\n` +
      `Paste your question or pick a quick topic above!`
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

export default function WhatsAppAgentWidget({
  whatsappNumber = '',
  whatsappGreeting = '',
  enabled = true,
  inLms = false,
  isAdmin = false,
  lmsUser = null,
  onDisableChatbot,
  profile = {},
}) {
  const isRegisteredStudent = Boolean(lmsUser && lmsUser.role === 'student');
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState(() => [
    {
      id: 'welcome',
      sender: 'bot',
      text: isRegisteredStudent
        ? `Hi ${lmsUser.firstName || lmsUser.name || 'Scholar'}! I am your AI Doubt-Clearing Agent. Paste any Paper 1 / Paper 2 question, quiz doubt, or theorist term and I will explain it.`
        : whatsappGreeting ||
          'Welcome to Mizpah R’s Academic Hub! Mentored by a 4× UGC-NET (JRF, 99.35%ile) & Routledge-published scholar. How can I help you crack NET/SET or level up your research today?',
    },
  ]);

  const dragMovedRef = useRef(false);
  const cleanDigits = useMemo(() => String(whatsappNumber || '').replace(/\D/g, ''), [whatsappNumber]);

  if (enabled === false) return null;

  const quickTopics = isRegisteredStudent ? STUDENT_DOUBT_TOPICS : MARKETING_TOPICS;

  const sendMessage = (text) => {
    const trimmed = String(text || '').trim();
    if (!trimmed) return;
    const reply = buildAiAgentReply(trimmed, {
      profile,
      student: isRegisteredStudent ? lmsUser : null,
    });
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
      ? `Hello Prof. Mizpah R, ${isRegisteredStudent ? `(${lmsUser.name || lmsUser.email}) I have a doubt: ` : 'I am interested in your Academic / UGC-NET program on mizpah360.in: '}${lastUserMsg}`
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
            aria-label={isRegisteredStudent ? 'AI Doubt-Clearing Agent' : 'Mizpah Academic Advisor'}
            initial={{ opacity: 0, y: 18, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.94 }}
            transition={{ duration: 0.2 }}
            onPointerDownCapture={(e) => e.stopPropagation()}
            className="flex w-[min(92vw,380px)] flex-col overflow-hidden rounded-3xl border border-emerald-200 bg-[#efeae2] shadow-2xl"
          >
            {/* Header (also serves as drag handle) */}
            <header className="flex cursor-grab items-center justify-between gap-2 bg-[#075e54] px-4 py-3 text-white active:cursor-grabbing">
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#25d366] text-[#062e18] shadow-xs">
                  <Award className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-extrabold">
                    {isRegisteredStudent ? 'AI Doubt-Clearing Agent' : 'Mizpah R • Academic Advisor'}
                  </p>
                  <p className="flex items-center gap-1 text-[11px] text-emerald-100">
                    <Sparkles className="h-3 w-3" aria-hidden="true" />
                    <span>
                      {isRegisteredStudent ? 'Paper 1 & 2 AI Tutor' : '4× UGC-NET (JRF) • Drag to Move'}
                    </span>
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                {isAdmin && onDisableChatbot && (
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      onDisableChatbot();
                    }}
                    title="Remove Chatbot from Website (can re-enable in Edit Portfolio)"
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

              {/* Quick Chips */}
              <div className="flex flex-wrap gap-1.5 pt-1">
                {quickTopics.map((t) => (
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

            {/* Primary WhatsApp Handoff */}
            <div className="border-t border-black/10 bg-[#f0f2f5] px-3 pt-2.5 pb-1.5">
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center gap-1.5 rounded-full bg-[#25d366] px-4 py-2 text-xs font-extrabold text-[#062e18] shadow-xs hover:bg-[#20bd5a]"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                <span>{isRegisteredStudent ? 'Ask Prof. Mizpah on WhatsApp' : 'Enroll / Chat on WhatsApp'}</span>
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
                Ask AI Agent
              </label>
              <input
                id="wa-bot-input"
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={isRegisteredStudent ? 'Paste question or doubt...' : 'Ask about coaching, fees, portal...'}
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
        className="flex h-14 w-14 items-center justify-center rounded-full bg-[#25d366] text-[#062e18] shadow-xl ring-2 ring-white transition hover:scale-105 hover:bg-[#20bd5a] cursor-grab active:cursor-grabbing"
      >
        {open ? (
          <Minus className="h-6 w-6" aria-hidden="true" />
        ) : (
          <MessageCircle className="h-7 w-7 fill-current" aria-hidden="true" />
        )}
      </button>
    </motion.div>
  );
}
