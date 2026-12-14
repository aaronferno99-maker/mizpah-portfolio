import { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Calendar,
  CheckCircle2,
  User,
  X,
} from 'lucide-react';
import FlipbookViewer, { PAGE_EFFECTS } from './FlipbookViewer';
import { usePdfPages } from './pdfPages';
import { playSuccessChord } from './soundEffects';

function isPdf(item) {
  const name = `${item?.fileName || ''} ${item?.previewUrl || ''}`.toLowerCase();
  return Boolean(item?.previewUrl) && /\.pdf(\b|$|\?)/.test(name);
}

/** Older flipbooks were typed text with {{terms}}; show each as a page. */
function textPages(item, onPickTerm) {
  const pages = item?.flipbookPages?.length
    ? item.flipbookPages
    : [{ heading: item?.title, paragraphs: [item?.description || ''] }];
  return pages.map((page, i) => ({
    node: (
      <div key={i} className="flex h-full flex-col gap-3 overflow-auto p-[6%] text-start text-indigo-950">
        <p className="text-[11px] font-extrabold uppercase tracking-wider text-violet-700">Page {i + 1}</p>
        <h3 className="text-lg font-extrabold leading-snug sm:text-xl">{page.heading}</h3>
        {(page.paragraphs || []).map((para, j) => (
          <p key={j} className="text-sm leading-relaxed text-slate-700">
            {para.split(/(\{\{[^}]+\}\})/g).map((part, k) => {
              const m = part.match(/^\{\{([^}]+)\}\}$/);
              if (!m) return <span key={k}>{part}</span>;
              return (
                <span
                  key={k}
                  role="button"
                  tabIndex={0}
                  onClick={(e) => {
                    e.stopPropagation();
                    onPickTerm(m[1].trim());
                  }}
                  className="rounded bg-amber-200 px-1 font-bold underline decoration-2 underline-offset-2 cursor-pointer"
                >
                  {m[1]}
                </span>
              );
            })}
          </p>
        ))}
      </div>
    ),
  }));
}

export default function InteractiveFlipbookModal({ item, isInstructor, onClose, onCompleteItem, onChangeEffect }) {
  const dialogRef = useRef(null);
  const [termName, setTermName] = useState('');
  const pdf = usePdfPages(item && isPdf(item) ? item.previewUrl : null);

  useEffect(() => {
    setTermName(item?.terms?.[0]?.term || '');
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

  const usingPdf = isPdf(item);
  const pages = usingPdf ? pdf.pages : textPages(item, setTermName);
  const aspect = usingPdf ? pdf.aspect : 0.75;
  const terms = item.terms || [];
  const term = terms.find((t) => t.term.toLowerCase() === termName.toLowerCase());
  const effect = item.pageEffect || 'magazine';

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
      <div className="w-full px-3 pt-3 pb-6 sm:px-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <span className="hidden shrink-0 items-center gap-1.5 rounded-full bg-violet-100 px-3 py-0.5 text-xs font-extrabold text-violet-800 sm:inline-flex">
              <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
              {item.paper}
            </span>
            <h2 id="flipbook-dialog-title" className="truncate text-lg font-extrabold text-indigo-950 sm:text-xl">
              {item.title}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            {isInstructor && onChangeEffect && (
              <label className="flex items-center gap-2 text-xs font-bold text-slate-600">
                Page effect
                <select
                  value={effect}
                  onChange={(e) => onChangeEffect(item.id, e.target.value)}
                  className="clay-input min-h-9! w-auto! rounded-full! py-1! text-xs!"
                >
                  {PAGE_EFFECTS.map((fx) => (
                    <option key={fx.id} value={fx.id}>
                      {fx.label}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {!isInstructor && (
              <button
                type="button"
                onClick={() => {
                  playSuccessChord();
                  onCompleteItem(item, null);
                  onClose();
                }}
                className="clay-pill-purple inline-flex h-10 items-center gap-2 px-4 text-sm font-extrabold cursor-pointer"
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                Mark as studied
              </button>
            )}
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

        {usingPdf && pdf.status === 'error' ? (
          <p className="rounded-2xl bg-rose-50 p-6 text-center text-sm font-bold text-rose-800">
            This PDF could not be opened. Please check your connection and try again.
          </p>
        ) : (
          <div className="h-[calc(100dvh-5rem)]">
          <FlipbookViewer
            fill
            pages={pages}
            effect={effect}
            aspect={aspect}
            loading={usingPdf && pdf.status === 'loading'}
            downloadUrl={item.allowDownload ? item.previewUrl : undefined}
          />
          </div>
        )}

        {terms.length > 0 && (
          <section aria-label="Key terms" className="mt-5 grid gap-4 lg:grid-cols-[1fr_1.3fr]">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-violet-700">Key terms</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {terms.map((t) => (
                  <button
                    key={t.term}
                    type="button"
                    onClick={() => setTermName(t.term)}
                    aria-pressed={termName === t.term}
                    className={`rounded-full px-3 py-1.5 text-xs font-bold cursor-pointer ${
                      termName === t.term ? 'bg-violet-700 text-white' : 'bg-amber-100 text-indigo-950 hover:bg-amber-200'
                    }`}
                  >
                    {t.term}
                  </button>
                ))}
              </div>
            </div>
            {term && (
              <div aria-live="polite" className="rounded-2xl border border-violet-100 bg-white p-4 text-sm text-indigo-950">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-base font-extrabold">{term.term}</h3>
                  {term.year && (
                    <span className="inline-flex items-center gap-1 font-mono text-xs font-bold">
                      <Calendar className="h-3.5 w-3.5 text-violet-700" aria-hidden="true" />
                      {term.year}
                    </span>
                  )}
                </div>
                <p className="mt-2 leading-relaxed text-slate-700">{term.definition}</p>
                {(term.author || term.book) && (
                  <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                    <User className="h-3.5 w-3.5" aria-hidden="true" />
                    {[term.author, term.book].filter(Boolean).join(', ')}
                  </p>
                )}
                {term.analysisApplication && (
                  <p className="mt-2 rounded-xl bg-amber-50 p-3 text-xs leading-relaxed">{term.analysisApplication}</p>
                )}
              </div>
            )}
          </section>
        )}

      </div>
    </dialog>
  );
}
