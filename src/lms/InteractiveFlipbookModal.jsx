import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlignJustify,
  BookOpen,
  Calendar,
  CheckCircle2,
  Edit3,
  Highlighter,
  Plus,
  StickyNote,
  Trash2,
  Type,
  Underline,
  User,
  X,
} from 'lucide-react';
import FlipbookViewer, { PAGE_EFFECTS } from './FlipbookViewer';
import { usePdfPages } from './pdfPages';
import { useStudyFile } from './studyFiles';
import { playSuccessChord } from './soundEffects';

const HIGHLIGHT_STYLES = [
  { id: 'yellow', label: 'Amber', bg: 'bg-amber-200/85', swatch: '#fde68a' },
  { id: 'mint', label: 'Mint', bg: 'bg-emerald-200/80', swatch: '#a7f3d0' },
  { id: 'rose', label: 'Rose', bg: 'bg-rose-200/80', swatch: '#fecdd3' },
  { id: 'sky', label: 'Sky', bg: 'bg-sky-200/80', swatch: '#bae6fd' },
  {
    id: 'underline',
    label: 'Underline',
    bg: 'bg-transparent underline decoration-rose-600 decoration-2 underline-offset-4',
    swatch: '#ffffff',
  },
];

function getAnnotationsKey(studentKey, itemId) {
  const safeStudent = String(studentKey || 'guest').toLowerCase().replace(/[^a-z0-9_-]/g, '_');
  const safeItem = String(itemId || 'book').replace(/[^a-z0-9_-]/g, '_');
  return `mizpah_flipbook_annotations_${safeStudent}_${safeItem}`;
}

function readAnnotations(studentKey, itemId) {
  try {
    const raw = JSON.parse(localStorage.getItem(getAnnotationsKey(studentKey, itemId)));
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

function writeAnnotations(studentKey, itemId, list) {
  try {
    localStorage.setItem(getAnnotationsKey(studentKey, itemId), JSON.stringify(list));
  } catch {
    // Ignore storage quota errors
  }
}

function isPdf(item) {
  const name = `${item?.fileName || ''} ${item?.previewUrl || ''}`.toLowerCase();
  return Boolean(item?.previewUrl) && /\.pdf(\b|$|\?)/.test(name);
}

function wrapTextWithHighlights(plainStr, pageAnns, keyPrefix, onOpenNotes) {
  let segments = [{ text: plainStr, styleId: null, note: '' }];
  for (const ann of pageAnns) {
    if (!ann.snippet || ann.snippet.length < 2) continue;
    const next = [];
    for (const seg of segments) {
      if (seg.styleId) {
        next.push(seg);
        continue;
      }
      const idx = seg.text.toLowerCase().indexOf(ann.snippet.toLowerCase());
      if (idx === -1) {
        next.push(seg);
      } else {
        if (idx > 0) next.push({ text: seg.text.slice(0, idx), styleId: null, note: '' });
        next.push({
          text: seg.text.slice(idx, idx + ann.snippet.length),
          styleId: ann.styleId,
          note: ann.note,
        });
        if (idx + ann.snippet.length < seg.text.length) {
          next.push({ text: seg.text.slice(idx + ann.snippet.length), styleId: null, note: '' });
        }
      }
    }
    segments = next;
  }
  return segments.map((seg, sIdx) => {
    if (!seg.styleId) return <span key={`${keyPrefix}-${sIdx}`}>{seg.text}</span>;
    const styleDef = HIGHLIGHT_STYLES.find((s) => s.id === seg.styleId) || HIGHLIGHT_STYLES[0];
    return (
      <mark
        key={`${keyPrefix}-${sIdx}`}
        title={seg.note || 'Highlighted passage'}
        onClick={(e) => {
          e.stopPropagation();
          onOpenNotes();
        }}
        className={`rounded px-1 py-0.5 text-indigo-950 cursor-pointer ${styleDef.bg}`}
      >
        {seg.text}
      </mark>
    );
  });
}

/** Older flipbooks were typed text with {{terms}}; show each as a readable page with highlights. */
function textPages(item, onPickTerm, annotations, fontScale, onHighlightPara) {
  const pages = item?.flipbookPages?.length
    ? item.flipbookPages
    : [{ heading: item?.title, paragraphs: [item?.description || ''] }];

  const fontClass =
    fontScale === 'large'
      ? 'text-base sm:text-lg leading-[1.85]'
      : fontScale === 'normal'
      ? 'text-sm leading-relaxed'
      : 'text-[15px] sm:text-base leading-[1.78]';

  return pages.map((page, i) => {
    const pageNum = page.pageNumber || i + 1;
    const pageAnns = annotations.filter((a) => !a.pageNumber || a.pageNumber === pageNum);
    return {
      node: (
        <div
          key={i}
          className="flex h-full flex-col gap-3.5 overflow-auto p-5 sm:p-[6%] text-start text-indigo-950"
        >
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-violet-700">
            Page {pageNum}
          </p>
          <h3 className="text-lg font-extrabold leading-snug sm:text-2xl">{page.heading}</h3>
          {(page.paragraphs || []).map((para, j) => (
            <div key={j} className="space-y-1">
              <p className={`text-slate-800 ${fontClass}`}>
                {para.split(/(\{\{[^}]+\}\})/g).map((part, k) => {
                  const m = part.match(/^\{\{([^}]+)\}\}$/);
                  if (!m) {
                    return (
                      <span key={k}>
                        {wrapTextWithHighlights(part, pageAnns, `${i}-${j}-${k}`, () =>
                          onHighlightPara('', pageNum, true)
                        )}
                      </span>
                    );
                  }
                  return (
                    <span
                      key={k}
                      role="button"
                      tabIndex={0}
                      onClick={(e) => {
                        e.stopPropagation();
                        onPickTerm(m[1].trim());
                      }}
                      className="rounded bg-amber-200 px-1.5 py-0.5 font-bold underline decoration-2 underline-offset-2 cursor-pointer"
                    >
                      {m[1]}
                    </span>
                  );
                })}
              </p>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  const sel = typeof window !== 'undefined' ? window.getSelection()?.toString().trim() : '';
                  onHighlightPara(sel || para.replace(/\{\{|\}\}/g, '').slice(0, 140), pageNum, false);
                }}
                className="inline-flex items-center gap-1 rounded-full bg-amber-100/80 px-2 py-0.5 text-[10px] font-bold text-amber-900 hover:bg-amber-200 cursor-pointer"
              >
                <Highlighter className="h-3 w-3" aria-hidden="true" />
                <span>Highlight / Note</span>
              </button>
            </div>
          ))}
        </div>
      ),
    };
  });
}

export default function InteractiveFlipbookModal({
  item,
  studentKey = 'guest',
  isInstructor,
  onClose,
  onCompleteItem,
  onChangeEffect,
}) {
  const dialogRef = useRef(null);
  const [termName, setTermName] = useState('');
  const [readingMode, setReadingMode] = useState('paged'); // 'paged' | 'scroll'
  const [fontScale, setFontScale] = useState('comfortable'); // 'normal' | 'comfortable' | 'large'
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );

  const [annotations, setAnnotations] = useState([]);
  const [notesOpen, setNotesOpen] = useState(false);
  const [activeStyle, setActiveStyle] = useState('yellow');
  const [draftPassage, setDraftPassage] = useState('');
  const [draftNote, setDraftNote] = useState('');
  const [draftPageNumber, setDraftPageNumber] = useState(1);
  const [editingAnnotationId, setEditingAnnotationId] = useState(null);

  const studyFile = useStudyFile(item && isPdf(item) ? item.previewUrl : null);
  const drawn = usePdfPages(studyFile.file);
  // The file is downloaded first, then its pages are drawn
  const pdf = studyFile.error
    ? { ...drawn, status: 'error' }
    : studyFile.file
      ? drawn
      : { ...drawn, status: 'loading' };

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    setTermName(item?.terms?.[0]?.term || '');
    setNotesOpen(false);
    setDraftPassage('');
    setDraftNote('');
    setEditingAnnotationId(null);
    if (item) {
      setAnnotations(readAnnotations(studentKey, item.id));
    } else {
      setAnnotations([]);
    }
  }, [item, studentKey]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (item && !dialog.open) dialog.showModal();
    else if (!item && dialog.open) dialog.close();
  }, [item]);

  const persistAnnotations = (next) => {
    setAnnotations(next);
    if (item) writeAnnotations(studentKey, item.id, next);
  };

  const handleSaveAnnotation = (e) => {
    e.preventDefault();
    const snippet = draftPassage.trim();
    if (!snippet) return;
    if (editingAnnotationId) {
      persistAnnotations(
        annotations.map((a) =>
          a.id === editingAnnotationId
            ? { ...a, snippet, note: draftNote.trim(), styleId: activeStyle, pageNumber: draftPageNumber }
            : a
        )
      );
      setEditingAnnotationId(null);
    } else {
      persistAnnotations([
        {
          id: `ann-${Date.now()}`,
          snippet,
          note: draftNote.trim(),
          styleId: activeStyle,
          pageNumber: draftPageNumber,
        },
        ...annotations,
      ]);
    }
    setDraftPassage('');
    setDraftNote('');
  };

  const usingPdf = useMemo(() => isPdf(item), [item]);
  const pages = useMemo(() => {
    if (!item) return [];
    if (usingPdf) return pdf.pages;
    return textPages(item, setTermName, annotations, fontScale, (snippet, pNum, onlyOpen) => {
      if (!onlyOpen && snippet) {
        setDraftPassage(snippet);
        setDraftPageNumber(pNum || 1);
      }
      setNotesOpen(true);
    });
  }, [annotations, fontScale, item, pdf.pages, usingPdf]);

  if (!item) {
    return <dialog ref={dialogRef} className="clay-dialog clay-dialog-full" />;
  }

  const aspect = usingPdf ? pdf.aspect : 0.75;
  const terms = item.terms || [];
  const term = terms.find((t) => t.term.toLowerCase() === termName.toLowerCase());
  // Automatically adjust layout to single-page on mobile devices
  const effect = isMobile ? 'onepage' : item.pageEffect || 'magazine';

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
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="hidden shrink-0 items-center gap-1.5 rounded-full bg-violet-100 px-3 py-0.5 text-xs font-extrabold text-violet-800 sm:inline-flex">
              <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
              {item.paper}
            </span>
            <h2 id="flipbook-dialog-title" className="truncate text-base font-extrabold text-indigo-950 sm:text-xl">
              {item.title}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {/* Reading Option 1 & 2: Kindle Page/2-Page vs Continuous Vertical Scroll */}
            <div className="inline-flex rounded-full border border-violet-200 bg-white p-0.5 shadow-xs">
              <button
                type="button"
                onClick={() => setReadingMode('paged')}
                className={`inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-[11px] font-extrabold cursor-pointer ${
                  readingMode === 'paged' ? 'bg-violet-700 text-white' : 'text-indigo-950'
                }`}
              >
                <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isMobile ? 'Kindle Page' : 'Kindle Spread'}</span>
              </button>
              <button
                type="button"
                onClick={() => setReadingMode('scroll')}
                className={`inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-[11px] font-extrabold cursor-pointer ${
                  readingMode === 'scroll' ? 'bg-violet-700 text-white' : 'text-indigo-950'
                }`}
              >
                <AlignJustify className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Vertical Scroll</span>
              </button>
            </div>

            {!usingPdf && (
              <button
                type="button"
                onClick={() =>
                  setFontScale((f) => (f === 'normal' ? 'comfortable' : f === 'comfortable' ? 'large' : 'normal'))
                }
                className="inline-flex h-9 items-center gap-1 rounded-full bg-white px-3 text-[11px] font-extrabold text-indigo-950 shadow-sm cursor-pointer"
                title="Adjust textbook font size"
              >
                <Type className="h-3.5 w-3.5 text-violet-700" aria-hidden="true" />
                <span>{fontScale === 'large' ? 'Text XL' : fontScale === 'normal' ? 'Text S' : 'Text M'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setNotesOpen((o) => !o)}
              className={`inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[11px] font-extrabold shadow-sm cursor-pointer ${
                notesOpen ? 'bg-amber-400 text-indigo-950' : 'bg-white text-indigo-950 hover:bg-amber-50'
              }`}
            >
              <StickyNote className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Notes ({annotations.length})</span>
            </button>

            {isInstructor && onChangeEffect && readingMode === 'paged' && !isMobile && (
              <label className="hidden items-center gap-2 text-xs font-bold text-slate-600 sm:flex">
                Effect
                <select
                  value={item.pageEffect || 'magazine'}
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
                className="clay-pill-purple inline-flex h-9 items-center gap-1.5 px-3.5 text-xs font-extrabold cursor-pointer"
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                <span>Mark studied</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Close flipbook"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-indigo-950 shadow-sm hover:bg-violet-100 cursor-pointer"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className={`grid gap-4 ${notesOpen ? 'lg:grid-cols-[1fr_340px]' : 'grid-cols-1'}`}>
          <div>
            {usingPdf && pdf.status === 'error' ? (
              <p className="rounded-2xl bg-rose-50 p-6 text-center text-sm font-bold text-rose-800">
                This PDF could not be opened. Please check your connection and try again.
              </p>
            ) : readingMode === 'scroll' ? (
              /* Continuous Vertical Scrolling Mode */
              <div className="max-h-[calc(100dvh-7.5rem)] space-y-4 overflow-y-auto rounded-2xl bg-[#f4f1ea] p-3 sm:p-5">
                {usingPdf && pdf.status === 'loading' ? (
                  <p className="p-6 text-center text-sm font-bold text-slate-600">Loading pages…</p>
                ) : (
                  pages.map((pg, idx) => (
                    <div
                      key={idx}
                      className="guard-selectable mx-auto max-w-3xl overflow-hidden rounded-2xl border border-violet-200/80 bg-white shadow-sm"
                    >
                      {pg.src ? (
                        <img src={pg.src} alt={`Page ${idx + 1}`} className="w-full h-auto block" />
                      ) : (
                        pg.node
                      )}
                    </div>
                  ))
                )}
              </div>
            ) : (
              /* Kindle Paged Mode (1-page mobile / 2-page desktop) */
              <div className="h-[calc(100dvh-6.5rem)] min-h-[420px]">
                <FlipbookViewer
                  fill
                  pages={pages}
                  effect={effect}
                  aspect={aspect}
                  loading={usingPdf && pdf.status === 'loading'}
                  downloadUrl={item.allowDownload ? studyFile.url : undefined}
                  downloadName={item.fileName || `${item.title}.pdf`}
                />
              </div>
            )}
          </div>

          {/* Individual Student Highlights, Underlines & Personal Notes Drawer */}
          {notesOpen && (
            <aside className="clay-card-lavender flex max-h-[calc(100dvh-7.5rem)] flex-col gap-3 overflow-y-auto p-4">
              <form onSubmit={handleSaveAnnotation} className="space-y-2.5 rounded-2xl bg-white p-3 shadow-xs">
                <p className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-violet-800">
                  <Highlighter className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{editingAnnotationId ? 'Edit Highlight / Note' : 'Add Highlight or Note'}</span>
                </p>

                <div className="flex flex-wrap gap-1.5">
                  {HIGHLIGHT_STYLES.map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setActiveStyle(st.id)}
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-extrabold cursor-pointer ${
                        activeStyle === st.id ? 'border-violet-700 ring-2 ring-violet-400' : 'border-slate-300'
                      }`}
                      style={{ backgroundColor: st.swatch, color: '#1e1b4b' }}
                    >
                      {st.id === 'underline' && <Underline className="h-3 w-3" aria-hidden="true" />}
                      <span>{st.label}</span>
                    </button>
                  ))}
                </div>

                <textarea
                  rows={2}
                  required
                  data-no-copy
                  value={draftPassage}
                  onChange={(e) => setDraftPassage(e.target.value)}
                  placeholder="Select or type the sentence to highlight..."
                  className="clay-input text-xs!"
                />
                <textarea
                  rows={2}
                  value={draftNote}
                  onChange={(e) => setDraftNote(e.target.value)}
                  placeholder="Personal study note (saved to your account)..."
                  className="clay-input text-xs!"
                />
                <div className="flex items-center justify-between gap-2">
                  <label className="text-[11px] font-bold text-slate-600">
                    Page
                    <input
                      type="number"
                      min={1}
                      value={draftPageNumber}
                      onChange={(e) => setDraftPageNumber(Math.max(1, Number(e.target.value) || 1))}
                      className="ms-1.5 w-14 rounded-lg border border-slate-300 px-2 py-0.5 text-xs"
                    />
                  </label>
                  <div className="flex gap-1.5">
                    {editingAnnotationId && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingAnnotationId(null);
                          setDraftPassage('');
                          setDraftNote('');
                        }}
                        className="rounded-full border border-slate-300 px-3 py-1 text-[11px] font-bold cursor-pointer"
                      >
                        Cancel
                      </button>
                    )}
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1 rounded-full bg-violet-700 px-3.5 py-1.5 text-[11px] font-extrabold text-white hover:bg-violet-800 cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{editingAnnotationId ? 'Update' : 'Save'}</span>
                    </button>
                  </div>
                </div>
              </form>

              <ul className="space-y-2" role="list">
                {annotations.length === 0 ? (
                  <li className="text-xs text-slate-600">
                    No saved annotations yet. Highlight text or click &ldquo;Highlight / Note&rdquo; on any page.
                  </li>
                ) : (
                  annotations.map((ann) => {
                    const st = HIGHLIGHT_STYLES.find((s) => s.id === ann.styleId) || HIGHLIGHT_STYLES[0];
                    return (
                      <li key={ann.id} className="rounded-xl border border-violet-100 bg-white p-2.5 text-xs space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold text-indigo-950 ${st.bg}`}>
                            Page {ann.pageNumber || 1}
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              aria-label="Edit highlight"
                              onClick={() => {
                                setEditingAnnotationId(ann.id);
                                setDraftPassage(ann.snippet);
                                setDraftNote(ann.note || '');
                                setActiveStyle(ann.styleId || 'yellow');
                                setDraftPageNumber(ann.pageNumber || 1);
                              }}
                              className="rounded p-1 text-violet-700 hover:bg-violet-100 cursor-pointer"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              aria-label="Delete highlight"
                              onClick={() => persistAnnotations(annotations.filter((a) => a.id !== ann.id))}
                              className="rounded p-1 text-rose-600 hover:bg-rose-100 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                        <p className="font-semibold text-indigo-950">&ldquo;{ann.snippet}&rdquo;</p>
                        {ann.note && <p className="text-[11px] italic text-slate-600">{ann.note}</p>}
                      </li>
                    );
                  })
                )}
              </ul>
            </aside>
          )}
        </div>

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
