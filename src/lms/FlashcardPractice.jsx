import { useEffect, useRef } from 'react';
import { ArrowRight, Layers, X } from 'lucide-react';
import FlashcardDeck from './FlashcardDeck';
import { titleText } from './itemTitle';

const PROMPT_STYLES = {
  light: {
    box: 'rounded-2xl border border-violet-200 bg-white p-4 text-start shadow-sm',
    title: 'text-indigo-950',
    text: 'text-slate-600',
    icon: 'bg-violet-100 text-violet-800',
    main: 'clay-pill-purple',
    second: 'bg-white text-violet-800 border border-violet-200 hover:bg-violet-50',
  },
  chalk: {
    box: 'dq-practice',
    title: '',
    text: '',
    icon: 'bg-white/15 text-[#f5c84c]',
    main: 'dq-btn dq-btn-main',
    second: 'dq-btn',
  },
  plum: {
    box: 'rounded-3xl border border-white/70 bg-white/90 p-5 text-start shadow-xl backdrop-blur-md',
    title: 'text-[#3b1d4a]',
    text: 'text-[#4a2559]',
    icon: 'bg-[#f3e6f1] text-[#5b3256]',
    main: 'bg-[#5b3256] text-white hover:bg-[#4a2549]',
    second: 'bg-white text-[#4a2559] border border-[#e6d3e3] hover:bg-[#faf3f9]',
  },
};

/**
 * Shown on the score screen: asks the student to practise the flashcards linked to this quiz.
 * `practice` is { count, onPractise, onBrowse } from the dashboard, or null when the professor turned it off.
 */
export function PractisePrompt({ practice, variant = 'light' }) {
  if (!practice) return null;
  const s = PROMPT_STYLES[variant] || PROMPT_STYLES.light;
  const chalk = variant === 'chalk';
  const btn = chalk ? '' : 'inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-extrabold shadow-sm cursor-pointer';
  const { count, onPractise, onBrowse } = practice;
  return (
    <section aria-label="Practise flashcards" className={s.box}>
      <div className="flex flex-wrap items-center gap-3">
        <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${s.icon}`}>
          <Layers className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1 basis-56">
          <p className={`text-base font-extrabold ${s.title}`}>
            {count ? 'Now practise the flashcards for this quiz' : 'Keep revising with flashcards'}
          </p>
          <p className={`text-sm ${s.text}`}>
            {count
              ? `${count} card${count === 1 ? '' : 's'} on this topic. Practising them right after the test helps the answers stick.`
              : 'Your professor has not added flashcards for this topic yet. You can practise cards from other topics meanwhile.'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {count > 0 ? (
            <button type="button" onClick={onPractise} className={`${btn} ${s.main}`}>
              <Layers className="h-4 w-4" aria-hidden="true" />
              Practise flashcards
            </button>
          ) : (
            onBrowse && (
              <button type="button" onClick={onBrowse} className={`${btn} ${s.second}`}>
                Browse flashcards
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            )
          )}
        </div>
      </div>
    </section>
  );
}

/** Full-screen practice of the flashcards linked to a quiz, opened from the score screen. */
export default function FlashcardPracticeModal({ practice, onClose, onOpenFlashcardsPage }) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (practice && !dialog.open) dialog.showModal();
    else if (!practice && dialog.open) dialog.close();
  }, [practice]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="fc-practice-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className="clay-dialog clay-dialog-full"
    >
      {practice && (
        <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-8 sm:py-8">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <span className="inline-block rounded-full bg-violet-100 px-3 py-0.5 text-xs font-extrabold uppercase tracking-wider text-violet-800">
                Flashcard practice
              </span>
              <h2 id="fc-practice-title" className="lms-name mt-2 text-2xl text-indigo-950">
                {titleText(practice.quiz.title)}
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Answer each card, then flip it to read the explanation.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close flashcard practice"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-indigo-950 shadow-sm hover:bg-violet-100 cursor-pointer"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-5">
            <FlashcardDeck cards={practice.cards} heading={practice.heading} alwaysOpen />
          </div>

          <div className="mt-6 flex flex-wrap justify-end gap-2">
            {onOpenFlashcardsPage && (
              <button
                type="button"
                onClick={() => onOpenFlashcardsPage(practice.quiz)}
                className="inline-flex items-center gap-1.5 rounded-full border border-violet-200 bg-white px-4 py-2 text-xs font-extrabold text-violet-800 shadow-sm hover:bg-violet-50 cursor-pointer"
              >
                See all flashcards for this topic
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="clay-pill-purple inline-flex items-center px-5 py-2 text-xs font-extrabold cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}
