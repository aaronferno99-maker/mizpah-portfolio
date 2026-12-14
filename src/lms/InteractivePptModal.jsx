import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Presentation,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { playSlideChime, playSuccessChord } from './soundEffects';

export default function InteractivePptModal({ item, onClose, onCompleteItem }) {
  const dialogRef = useRef(null);
  const [slideIdx, setSlideIdx] = useState(0);
  const [soundOn, setSoundOn] = useState(true);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const slides = item?.slides?.length
    ? item.slides
    : [
        {
          title: item?.title || 'Interactive Lecture Deck',
          badge: `Slide 01 • ${item?.paper || 'Paper 2'}`,
          summary: item?.description || 'Interactive visual summary and key exam takeaways.',
          bullets: [
            `Module: ${item?.module || 'Course Unit'}`,
            `Source deck: ${item?.fileName || 'Lecture_Slides.pptx'}`,
            'Use Next/Previous or arrow keys to navigate with interactive audio cues.',
          ],
          speakerNote: item?.description || 'Interactive slide deck prepared for revision.',
        },
      ];

  useEffect(() => {
    setSlideIdx(0);
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [item]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (item && !dialog.open) dialog.showModal();
    else if (!item && dialog.open) dialog.close();
  }, [item]);

  if (!item) {
    return <dialog ref={dialogRef} className="clay-dialog clay-dialog-full" />;
  }

  const current = slides[slideIdx] || slides[0];

  const stopSpeech = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  };

  const goToSlide = (nextIdx) => {
    stopSpeech();
    if (soundOn) playSlideChime();
    setSlideIdx(nextIdx);
  };

  const handleReadAloud = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (isSpeaking) {
      stopSpeech();
      return;
    }
    const text = `${current.title}. ${current.summary}. ${current.speakerNote || ''}`;
    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = 0.98;
    utter.onend = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utter);
  };

  const handleComplete = () => {
    stopSpeech();
    if (soundOn) playSuccessChord();
    onCompleteItem(item, null);
    onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="ppt-dialog-title"
      onCancel={(e) => {
        e.preventDefault();
        stopSpeech();
        onClose();
      }}
      className="clay-dialog clay-dialog-full"
    >
      <div className="mx-auto w-full max-w-6xl p-6 sm:p-8">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-0.5 text-xs font-extrabold text-amber-900">
              <Presentation className="h-3.5 w-3.5" aria-hidden="true" />
              Interactive Motion &amp; Sound PPT • {item.paper}
            </span>
            <h2 id="ppt-dialog-title" className="mt-2 text-xl font-extrabold text-indigo-950 sm:text-2xl">
              {item.title}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSoundOn((s) => !s)}
              aria-pressed={soundOn}
              className={`inline-flex h-10 items-center gap-1.5 rounded-full px-3.5 text-xs font-bold shadow-sm cursor-pointer ${
                soundOn ? 'bg-violet-700 text-white' : 'bg-white text-slate-700'
              }`}
            >
              {soundOn ? (
                <Volume2 className="h-4 w-4" aria-hidden="true" />
              ) : (
                <VolumeX className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{soundOn ? 'Sound On' : 'Muted'}</span>
            </button>

            <button
              type="button"
              onClick={handleReadAloud}
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-white px-3.5 text-xs font-bold text-indigo-950 shadow-sm hover:bg-violet-50 cursor-pointer"
            >
              <Sparkles className="h-4 w-4 text-violet-600" aria-hidden="true" />
              <span>{isSpeaking ? 'Stop Audio' : 'Narrate Slide'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                stopSpeech();
                onClose();
              }}
              aria-label="Close PPT viewer"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-indigo-950 shadow-sm hover:bg-violet-100 cursor-pointer"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Slide Progress Bar */}
        <div className="mt-4">
          <progress
            className="clay-progress"
            max={slides.length}
            value={slideIdx + 1}
            aria-label="Slide deck progress"
          />
        </div>

        {/* Animated Slide Stage */}
        <div className="mt-5 overflow-hidden rounded-3xl">
          <AnimatePresence mode="wait">
            <motion.div
              key={slideIdx}
              initial={{ opacity: 0, x: 28, scale: 0.98 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: -28, scale: 0.98 }}
              transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
              className="clay-banner p-6 sm:p-8 text-indigo-950"
            >
              <span className="inline-block rounded-full bg-white/85 px-3 py-1 text-xs font-extrabold text-violet-900 shadow-sm">
                {current.badge} ({slideIdx + 1} / {slides.length})
              </span>

              <h3 className="mt-4 text-2xl font-extrabold leading-snug text-indigo-950">
                {current.title}
              </h3>

              <p className="mt-2 text-sm font-semibold text-indigo-950/85 sm:text-base">
                {current.summary}
              </p>

              <ul className="mt-5 space-y-2.5" role="list">
                {current.bullets.map((b, bIdx) => (
                  <motion.li
                    key={b}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 + bIdx * 0.08, duration: 0.28 }}
                    className="flex items-start gap-2.5 rounded-2xl bg-white/85 px-4 py-3 text-sm font-medium text-indigo-950 shadow-sm"
                  >
                    <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-violet-600" />
                    <span>{b}</span>
                  </motion.li>
                ))}
              </ul>

              {current.speakerNote && (
                <p className="mt-4 rounded-2xl bg-indigo-950/10 p-3 text-xs font-semibold text-indigo-950">
                  Professor Note: {current.speakerNote}
                </p>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Navigation Controls */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={slideIdx === 0}
              onClick={() => goToSlide(Math.max(0, slideIdx - 1))}
              className="inline-flex h-10 items-center gap-1 rounded-full bg-white px-4 text-xs font-bold text-indigo-950 shadow-sm disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              Prev Slide
            </button>
            <button
              type="button"
              disabled={slideIdx >= slides.length - 1}
              onClick={() => goToSlide(Math.min(slides.length - 1, slideIdx + 1))}
              className="inline-flex h-10 items-center gap-1 rounded-full bg-white px-4 text-xs font-bold text-indigo-950 shadow-sm disabled:opacity-40 cursor-pointer"
            >
              Next Slide
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleComplete}
            className="clay-pill-purple inline-flex h-10 items-center gap-2 px-5 text-xs font-extrabold cursor-pointer"
          >
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            <span>Complete Deck</span>
          </button>
        </div>
      </div>
    </dialog>
  );
}
