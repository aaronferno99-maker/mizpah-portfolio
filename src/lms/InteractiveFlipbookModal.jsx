import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileText,
  Sparkles,
  User,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { playPageTurn, playSuccessChord } from './soundEffects';

export default function InteractiveFlipbookModal({ item, onClose, onCompleteItem }) {
  const dialogRef = useRef(null);
  const [pageIdx, setPageIdx] = useState(0);
  const [selectedTerm, setSelectedTerm] = useState(null);
  const [soundOn, setSoundOn] = useState(true);
  const [viewMode, setViewMode] = useState('flipbook'); // 'flipbook' | 'rawpdf'

  const pages = item?.flipbookPages?.length
    ? item.flipbookPages
    : [
        {
          pageNumber: 1,
          heading: item?.title || 'Study Material Flipbook',
          paragraphs: [
            item?.description ||
              'Explore highlighted literary terms in this flipbook to reveal definitions, publication years, author names, book titles, and analysis strategies.',
          ],
        },
      ];

  const terms = item?.terms || [];

  useEffect(() => {
    setPageIdx(0);
    setSelectedTerm(terms[0] || null);
    setViewMode('flipbook');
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

  const currentPage = pages[pageIdx] || pages[0];

  const turnPage = (next) => {
    if (soundOn) playPageTurn();
    setPageIdx(next);
  };

  // Render paragraph with clickable {{Term}} tokens
  const renderRichParagraph = (text) => {
    const parts = text.split(/(\{\{[^}]+\}\})/g);
    return parts.map((part, i) => {
      const match = part.match(/^\{\{([^}]+)\}\}$/);
      if (!match) return <span key={i}>{part}</span>;

      const termName = match[1].trim();
      const matchedTerm =
        terms.find((t) => t.term.toLowerCase() === termName.toLowerCase()) || {
          term: termName,
          definition: 'Key conceptual term highlighted for literary & exam analysis.',
          year: '—',
          author: 'Course Reference',
          book: item.title,
          analysisApplication:
            'Define this concept briefly, anchor it to its theorist and year, and cite textual evidence.',
        };
      const isSelected = selectedTerm?.term === matchedTerm.term;

      return (
        <button
          key={i}
          type="button"
          onClick={() => {
            if (soundOn) playPageTurn();
            setSelectedTerm(matchedTerm);
          }}
          className={`mx-0.5 inline-flex items-center rounded-lg px-2 py-0.5 text-sm font-extrabold underline decoration-2 underline-offset-2 transition-colors cursor-pointer ${
            isSelected
              ? 'bg-violet-700 text-white'
              : 'bg-amber-200/90 text-indigo-950 hover:bg-amber-300'
          }`}
        >
          {termName}
        </button>
      );
    });
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="flipbook-dialog-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className="clay-dialog clay-dialog-full"
    >
      <div className="mx-auto w-full max-w-6xl p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-100 px-3 py-0.5 text-xs font-extrabold text-violet-800">
              <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
              Interactive PDF Flipbook • {item.paper}
            </span>
            <h2 id="flipbook-dialog-title" className="mt-2 text-xl font-extrabold text-indigo-950 sm:text-2xl">
              {item.title}
            </h2>
            <p className="mt-0.5 text-xs font-medium text-slate-600">
              Click any highlighted term to pop up its Definition, Year, Author, Book &amp; Literary
              Analysis guide.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {item.previewUrl && (
              <button
                type="button"
                onClick={() => setViewMode((m) => (m === 'flipbook' ? 'rawpdf' : 'flipbook'))}
                className="inline-flex h-10 items-center gap-1.5 rounded-full bg-white px-3.5 text-xs font-bold text-violet-800 shadow-sm cursor-pointer"
              >
                <FileText className="h-4 w-4" aria-hidden="true" />
                <span>{viewMode === 'flipbook' ? 'View Uploaded PDF' : 'Interactive Flipbook'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setSoundOn((s) => !s)}
              aria-pressed={soundOn}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-indigo-950 shadow-sm cursor-pointer"
              aria-label={soundOn ? 'Mute page turn sound' : 'Enable page turn sound'}
            >
              {soundOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close flipbook"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-indigo-950 shadow-sm hover:bg-violet-100 cursor-pointer"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {viewMode === 'rawpdf' && item.previewUrl ? (
          <div className="mt-5">
            <iframe
              src={/^(https:|blob:)/.test(item.previewUrl || '') ? item.previewUrl : undefined}
              title={item.title}
              className="h-[60dvh] w-full rounded-2xl border border-violet-200 bg-white"
            />
          </div>
        ) : (
          <div className="mt-5 grid gap-5 lg:grid-cols-12">
            {/* Left: Flipbook Page */}
            <div className="lg:col-span-7" style={{ perspective: '1200px' }}>
              <AnimatePresence mode="wait">
                <motion.article
                  key={pageIdx}
                  initial={{ opacity: 0, rotateY: -12 }}
                  animate={{ opacity: 1, rotateY: 0 }}
                  exit={{ opacity: 0, rotateY: 12 }}
                  transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                  className="clay-card flex min-h-72 flex-col justify-between p-6"
                >
                  <div>
                    <div className="flex items-center justify-between text-xs font-bold text-violet-700">
                      <span>{item.fileName || 'Interactive_Reader.pdf'}</span>
                      <span>
                        Page {pageIdx + 1} of {pages.length}
                      </span>
                    </div>
                    <h3 className="mt-3 text-lg font-extrabold text-indigo-950">
                      {currentPage.heading}
                    </h3>
                    <div className="mt-3 space-y-3 text-sm leading-relaxed text-slate-700">
                      {currentPage.paragraphs.map((p, idx) => (
                        <p key={idx}>{renderRichParagraph(p)}</p>
                      ))}
                    </div>
                  </div>

                  {/* Quick Term Chips for this PDF */}
                  {terms.length > 0 && (
                    <div className="mt-5 border-t border-violet-100 pt-3">
                      <p className="mb-2 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                        Clickable Terms Index
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {terms.map((t) => (
                          <button
                            key={t.term}
                            type="button"
                            onClick={() => setSelectedTerm(t)}
                            className={`rounded-full px-2.5 py-1 text-xs font-bold cursor-pointer ${
                              selectedTerm?.term === t.term
                                ? 'clay-pill-purple text-white'
                                : 'bg-amber-100 text-amber-950 hover:bg-amber-200'
                            }`}
                          >
                            {t.term}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </motion.article>
              </AnimatePresence>

              <div className="mt-4 flex items-center justify-between">
                <button
                  type="button"
                  disabled={pageIdx === 0}
                  onClick={() => turnPage(Math.max(0, pageIdx - 1))}
                  className="inline-flex h-10 items-center gap-1 rounded-full bg-white px-4 text-xs font-bold text-indigo-950 shadow-sm disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  Prev Page
                </button>
                <button
                  type="button"
                  disabled={pageIdx >= pages.length - 1}
                  onClick={() => turnPage(Math.min(pages.length - 1, pageIdx + 1))}
                  className="inline-flex h-10 items-center gap-1 rounded-full bg-white px-4 text-xs font-bold text-indigo-950 shadow-sm disabled:opacity-40 cursor-pointer"
                >
                  Next Page
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Right: Term Analysis Popup Inspector */}
            <aside
              aria-live="polite"
              className="clay-card-lavender flex flex-col justify-between p-5 lg:col-span-5"
            >
              {selectedTerm ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-white px-3 py-1 text-[11px] font-extrabold text-violet-800 shadow-sm">
                      Term Breakdown
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono text-xs font-bold text-indigo-950">
                      <Calendar className="h-3.5 w-3.5 text-violet-700" aria-hidden="true" />
                      {selectedTerm.year}
                    </span>
                  </div>

                  <h3 className="text-xl font-black text-indigo-950">{selectedTerm.term}</h3>

                  <div className="rounded-2xl bg-white/85 p-3 text-xs leading-relaxed text-slate-800 shadow-sm">
                    <p className="font-extrabold uppercase tracking-wider text-violet-700">
                      Definition
                    </p>
                    <p className="mt-1">{selectedTerm.definition}</p>
                  </div>

                  <div className="grid gap-2 text-xs">
                    <div className="rounded-xl bg-white/80 p-2.5">
                      <span className="flex items-center gap-1 font-extrabold text-violet-800">
                        <User className="h-3.5 w-3.5" aria-hidden="true" />
                        Author Name
                      </span>
                      <p className="mt-0.5 font-semibold text-indigo-950">{selectedTerm.author}</p>
                    </div>
                    <div className="rounded-xl bg-white/80 p-2.5">
                      <span className="flex items-center gap-1 font-extrabold text-violet-800">
                        <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                        Book / Primary Work
                      </span>
                      <p className="mt-0.5 font-semibold text-indigo-950">
                        <em>{selectedTerm.book}</em>
                      </p>
                    </div>
                  </div>

                  <div className="clay-card-butter p-3 text-xs text-indigo-950">
                    <p className="flex items-center gap-1 font-extrabold text-amber-900">
                      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                      How to Apply in Literary Analysis
                    </p>
                    <p className="mt-1 leading-relaxed font-medium">
                      {selectedTerm.analysisApplication}
                    </p>
                  </div>
                </div>
              ) : (
                <p className="text-sm font-medium text-indigo-950">
                  Select any highlighted term on the left page to view its Definition, Year, Author,
                  Book, and Analysis guide.
                </p>
              )}

              <button
                type="button"
                onClick={() => {
                  if (soundOn) playSuccessChord();
                  onCompleteItem(item, null);
                  onClose();
                }}
                className="clay-pill-purple mt-4 flex h-10 w-full items-center justify-center gap-2 text-xs font-extrabold cursor-pointer"
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                <span>Mark Flipbook Studied</span>
              </button>
            </aside>
          </div>
        )}
      </div>
    </dialog>
  );
}
