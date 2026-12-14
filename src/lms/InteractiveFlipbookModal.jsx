import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlignJustify,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Edit3,
  FileText,
  Highlighter,
  Plus,
  Sparkles,
  StickyNote,
  Trash2,
  Type,
  Underline,
  User,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { playPageTurn, playSuccessChord } from './soundEffects';

const HIGHLIGHT_STYLES = [
  { id: 'yellow', label: 'Amber', bg: 'bg-amber-200/85', border: 'border-amber-400', swatch: '#fde68a' },
  { id: 'mint', label: 'Mint', bg: 'bg-emerald-200/80', border: 'border-emerald-400', swatch: '#a7f3d0' },
  { id: 'rose', label: 'Rose', bg: 'bg-rose-200/80', border: 'border-rose-400', swatch: '#fecdd3' },
  { id: 'sky', label: 'Sky', bg: 'bg-sky-200/80', border: 'border-sky-400', swatch: '#bae6fd' },
  { id: 'underline', label: 'Underline', bg: 'bg-transparent underline decoration-rose-600 decoration-2 underline-offset-4', border: 'border-rose-400', swatch: '#ffffff' },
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

export default function InteractiveFlipbookModal({
  item,
  studentKey = 'guest',
  onClose,
  onCompleteItem,
}) {
  const dialogRef = useRef(null);
  const [pageIdx, setPageIdx] = useState(0);
  const [selectedTerm, setSelectedTerm] = useState(null);
  const [soundOn, setSoundOn] = useState(true);
  const [viewMode, setViewMode] = useState('flipbook'); // 'flipbook' | 'rawpdf'
  const [readingMode, setReadingMode] = useState('paged'); // 'paged' | 'scroll'
  const [fontScale, setFontScale] = useState('comfortable'); // 'normal' | 'comfortable' | 'large'
  const [inspectorTab, setInspectorTab] = useState('terms'); // 'terms' | 'notes'
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : false
  );

  const [annotations, setAnnotations] = useState([]);
  const [activeStyle, setActiveStyle] = useState('yellow');
  const [draftPassage, setDraftPassage] = useState('');
  const [draftNote, setDraftNote] = useState('');
  const [editingAnnotationId, setEditingAnnotationId] = useState(null);
  const [draftPageNumber, setDraftPageNumber] = useState(1);

  const pages = useMemo(
    () =>
      item?.flipbookPages?.length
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
          ],
    [item]
  );

  const terms = useMemo(() => item?.terms || [], [item]);

  useEffect(() => {
    const onResize = () => setIsDesktop(window.innerWidth >= 1024);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    setPageIdx(0);
    setSelectedTerm(terms[0] || null);
    setViewMode('flipbook');
    setInspectorTab('terms');
    setDraftPassage('');
    setDraftNote('');
    setEditingAnnotationId(null);
    if (item) {
      setAnnotations(readAnnotations(studentKey, item.id));
    } else {
      setAnnotations([]);
    }
  }, [item, studentKey, terms]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (item && !dialog.open) dialog.showModal();
    else if (!item && dialog.open) dialog.close();
  }, [item]);

  if (!item) {
    return <dialog ref={dialogRef} className="clay-dialog" />;
  }

  // On desktop in Kindle 'paged' mode, show 2 pages side-by-side when more than 1 page exists; on mobile always 1 page
  const twoPageMode = readingMode === 'paged' && isDesktop && pages.length > 1;
  const pageStep = twoPageMode ? 2 : 1;
  const visiblePages =
    readingMode === 'scroll'
      ? pages
      : twoPageMode
      ? pages.slice(pageIdx, pageIdx + 2)
      : [pages[pageIdx] || pages[0]];

  const turnPage = (next) => {
    if (soundOn) playPageTurn();
    setPageIdx(Math.max(0, Math.min(pages.length - 1, next)));
  };

  const persistAnnotations = (nextList) => {
    setAnnotations(nextList);
    writeAnnotations(studentKey, item.id, nextList);
  };

  const handleCaptureSelection = (pNum) => {
    const sel = typeof window !== 'undefined' ? window.getSelection()?.toString().trim() : '';
    if (sel) {
      setDraftPassage(sel);
      setDraftPageNumber(pNum);
      setInspectorTab('notes');
    }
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
      const next = [
        {
          id: `ann-${Date.now()}`,
          snippet,
          note: draftNote.trim(),
          styleId: activeStyle,
          pageNumber: draftPageNumber,
          updatedAt: new Date().toLocaleDateString(),
        },
        ...annotations,
      ];
      persistAnnotations(next);
    }
    setDraftPassage('');
    setDraftNote('');
  };

  const fontClass =
    fontScale === 'large'
      ? 'text-base sm:text-lg leading-[1.85]'
      : fontScale === 'normal'
      ? 'text-sm leading-relaxed'
      : 'text-[15px] sm:text-base leading-[1.78]';

  // Render paragraph with clickable {{Term}} tokens AND saved student highlights/underlines
  const renderRichParagraph = (text, pNum) => {
    const pageAnns = annotations.filter((a) => !a.pageNumber || a.pageNumber === pNum);
    const parts = String(text).split(/(\{\{[^}]+\}\})/g);

    const wrapWithHighlights = (plainStr, keyPrefix) => {
      let segments = [{ text: plainStr, styleId: null, note: '' }];
      for (const ann of pageAnns) {
        if (!ann.snippet || ann.snippet.length < 2) continue;
        const nextSegments = [];
        for (const seg of segments) {
          if (seg.styleId) {
            nextSegments.push(seg);
            continue;
          }
          const idx = seg.text.toLowerCase().indexOf(ann.snippet.toLowerCase());
          if (idx === -1) {
            nextSegments.push(seg);
          } else {
            if (idx > 0) nextSegments.push({ text: seg.text.slice(0, idx), styleId: null, note: '' });
            nextSegments.push({
              text: seg.text.slice(idx, idx + ann.snippet.length),
              styleId: ann.styleId,
              note: ann.note,
            });
            if (idx + ann.snippet.length < seg.text.length) {
              nextSegments.push({
                text: seg.text.slice(idx + ann.snippet.length),
                styleId: null,
                note: '',
              });
            }
          }
        }
        segments = nextSegments;
      }
      return segments.map((seg, sIdx) => {
        if (!seg.styleId) return <span key={`${keyPrefix}-${sIdx}`}>{seg.text}</span>;
        const styleDef = HIGHLIGHT_STYLES.find((s) => s.id === seg.styleId) || HIGHLIGHT_STYLES[0];
        return (
          <mark
            key={`${keyPrefix}-${sIdx}`}
            title={seg.note || 'Highlighted passage'}
            onClick={() => setInspectorTab('notes')}
            className={`rounded px-1 py-0.5 text-indigo-950 cursor-pointer ${styleDef.bg}`}
          >
            {seg.text}
          </mark>
        );
      });
    };

    return parts.map((part, i) => {
      const match = part.match(/^\{\{([^}]+)\}\}$/);
      if (!match) return <span key={i}>{wrapWithHighlights(part, i)}</span>;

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
            setInspectorTab('terms');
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
      className="clay-dialog m-0! h-dvh w-screen max-h-none! max-w-none! rounded-none! sm:m-auto! sm:h-auto sm:max-h-[94dvh]! sm:max-w-6xl! sm:rounded-3xl!"
    >
      <div className="p-4 sm:p-7">
        {/* Header + Reading Mode & Font Controls */}
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-violet-100 pb-4">
          <div className="min-w-0 flex-1">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-100 px-3 py-0.5 text-xs font-extrabold text-violet-800">
              <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
              Interactive Textbook • {item.paper}
            </span>
            <h2 id="flipbook-dialog-title" className="mt-1.5 text-lg font-extrabold text-indigo-950 sm:text-2xl">
              {item.title}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {/* Reading Mode Toggle: Kindle Paged vs Continuous Vertical Scroll */}
            <div className="inline-flex rounded-full border border-violet-200 bg-white p-0.5 shadow-xs">
              <button
                type="button"
                onClick={() => setReadingMode('paged')}
                className={`inline-flex h-8 items-center gap-1 rounded-full px-3 text-[11px] font-extrabold cursor-pointer ${
                  readingMode === 'paged' ? 'bg-violet-700 text-white' : 'text-indigo-950'
                }`}
              >
                <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isDesktop && pages.length > 1 ? 'Kindle 2-Page' : 'Kindle Page'}</span>
              </button>
              <button
                type="button"
                onClick={() => setReadingMode('scroll')}
                className={`inline-flex h-8 items-center gap-1 rounded-full px-3 text-[11px] font-extrabold cursor-pointer ${
                  readingMode === 'scroll' ? 'bg-violet-700 text-white' : 'text-indigo-950'
                }`}
              >
                <AlignJustify className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Vertical Scroll</span>
              </button>
            </div>

            {/* Font Size Toggle for Mobile & Desktop Readability */}
            <button
              type="button"
              onClick={() =>
                setFontScale((f) => (f === 'normal' ? 'comfortable' : f === 'comfortable' ? 'large' : 'normal'))
              }
              title="Adjust textbook font size"
              className="inline-flex h-9 items-center gap-1 rounded-full bg-white px-3 text-[11px] font-extrabold text-indigo-950 shadow-sm cursor-pointer"
            >
              <Type className="h-3.5 w-3.5 text-violet-700" aria-hidden="true" />
              <span>{fontScale === 'large' ? 'Text XL' : fontScale === 'normal' ? 'Text S' : 'Text M'}</span>
            </button>

            {item.previewUrl && (
              <button
                type="button"
                onClick={() => setViewMode((m) => (m === 'flipbook' ? 'rawpdf' : 'flipbook'))}
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white px-3 text-[11px] font-bold text-violet-800 shadow-sm cursor-pointer"
              >
                <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{viewMode === 'flipbook' ? 'PDF' : 'Reader'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setSoundOn((s) => !s)}
              aria-pressed={soundOn}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-indigo-950 shadow-sm cursor-pointer"
              aria-label={soundOn ? 'Mute page turn sound' : 'Enable page turn sound'}
            >
              {soundOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close flipbook"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-indigo-950 shadow-sm hover:bg-violet-100 cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {viewMode === 'rawpdf' && item.previewUrl ? (
          <div className="mt-5">
            <iframe
              src={item.previewUrl}
              title={item.title}
              className="h-[68dvh] w-full rounded-2xl border border-violet-200 bg-white"
            />
          </div>
        ) : (
          <div className="mt-5 grid gap-5 lg:grid-cols-12">
            {/* Left / Main Reader: Kindle Paged (1-page mobile / 2-page desktop) OR Continuous Vertical Scroll */}
            <div className="lg:col-span-8" style={{ perspective: '1400px' }}>
              {readingMode === 'scroll' ? (
                <div className="max-h-[66dvh] space-y-5 overflow-y-auto pr-1 sm:max-h-[68dvh]">
                  {pages.map((pg, idx) => (
                    <article
                      key={pg.pageNumber || idx}
                      onMouseUp={() => handleCaptureSelection(pg.pageNumber || idx + 1)}
                      onTouchEnd={() => handleCaptureSelection(pg.pageNumber || idx + 1)}
                      className="clay-card p-5 sm:p-7"
                    >
                      <div className="flex items-center justify-between text-xs font-bold text-violet-700">
                        <span>{item.fileName || 'Textbook_Reader'}</span>
                        <span>Page {pg.pageNumber || idx + 1}</span>
                      </div>
                      <h3 className="mt-2.5 text-lg font-extrabold text-indigo-950 sm:text-xl">
                        {pg.heading}
                      </h3>
                      <div className={`mt-3 space-y-3.5 text-slate-800 ${fontClass}`}>
                        {pg.paragraphs.map((p, pI) => (
                          <div key={pI} className="group relative">
                            <p>{renderRichParagraph(p, pg.pageNumber || idx + 1)}</p>
                            <button
                              type="button"
                              onClick={() => {
                                setDraftPassage(p.replace(/\{\{|\}\}/g, '').slice(0, 140));
                                setDraftPageNumber(pg.pageNumber || idx + 1);
                                setInspectorTab('notes');
                              }}
                              className="mt-1 inline-flex items-center gap-1 rounded-full bg-amber-100/80 px-2 py-0.5 text-[10px] font-bold text-amber-900 hover:bg-amber-200 cursor-pointer"
                            >
                              <Highlighter className="h-3 w-3" aria-hidden="true" />
                              <span>Highlight / Note</span>
                            </button>
                          </div>
                        ))}
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <>
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={`${pageIdx}-${twoPageMode}`}
                      initial={{ opacity: 0, rotateY: -10 }}
                      animate={{ opacity: 1, rotateY: 0 }}
                      exit={{ opacity: 0, rotateY: 10 }}
                      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                      className={`grid gap-4 ${twoPageMode ? 'lg:grid-cols-2' : 'grid-cols-1'}`}
                    >
                      {visiblePages.map((pg, vIdx) => {
                        const actualPageNum = pg.pageNumber || pageIdx + vIdx + 1;
                        return (
                          <article
                            key={actualPageNum}
                            onMouseUp={() => handleCaptureSelection(actualPageNum)}
                            onTouchEnd={() => handleCaptureSelection(actualPageNum)}
                            className="clay-card flex min-h-[340px] flex-col justify-between p-5 sm:min-h-[420px] sm:p-7"
                          >
                            <div>
                              <div className="flex items-center justify-between text-xs font-bold text-violet-700">
                                <span className="truncate">{item.fileName || 'Interactive_Reader'}</span>
                                <span>
                                  Page {actualPageNum} of {pages.length}
                                </span>
                              </div>
                              <h3 className="mt-3 text-lg font-extrabold text-indigo-950 sm:text-xl">
                                {pg.heading}
                              </h3>
                              <div className={`mt-3.5 space-y-4 text-slate-800 ${fontClass}`}>
                                {pg.paragraphs.map((p, idx) => (
                                  <div key={idx}>
                                    <p>{renderRichParagraph(p, actualPageNum)}</p>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setDraftPassage(p.replace(/\{\{|\}\}/g, '').slice(0, 140));
                                        setDraftPageNumber(actualPageNum);
                                        setInspectorTab('notes');
                                      }}
                                      className="mt-1 inline-flex items-center gap-1 rounded-full bg-amber-100/80 px-2 py-0.5 text-[10px] font-bold text-amber-900 hover:bg-amber-200 cursor-pointer"
                                    >
                                      <Highlighter className="h-3 w-3" aria-hidden="true" />
                                      <span>Highlight / Note</span>
                                    </button>
                                  </div>
                                ))}
                              </div>
                            </div>

                            {terms.length > 0 && vIdx === 0 && (
                              <div className="mt-5 border-t border-violet-100 pt-3">
                                <p className="mb-2 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                                  Clickable Terms
                                </p>
                                <div className="flex flex-wrap gap-1.5">
                                  {terms.map((t) => (
                                    <button
                                      key={t.term}
                                      type="button"
                                      onClick={() => {
                                        setSelectedTerm(t);
                                        setInspectorTab('terms');
                                      }}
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
                          </article>
                        );
                      })}
                    </motion.div>
                  </AnimatePresence>

                  <div className="mt-4 flex items-center justify-between">
                    <button
                      type="button"
                      disabled={pageIdx === 0}
                      onClick={() => turnPage(pageIdx - pageStep)}
                      className="inline-flex h-11 items-center gap-1 rounded-full bg-white px-4 text-xs font-extrabold text-indigo-950 shadow-sm disabled:opacity-40 cursor-pointer"
                    >
                      <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                      Prev Page
                    </button>
                    <span className="font-mono text-xs font-bold text-slate-600">
                      {pageIdx + 1} / {pages.length}
                    </span>
                    <button
                      type="button"
                      disabled={pageIdx + pageStep >= pages.length}
                      onClick={() => turnPage(pageIdx + pageStep)}
                      className="inline-flex h-11 items-center gap-1 rounded-full bg-white px-4 text-xs font-extrabold text-indigo-950 shadow-sm disabled:opacity-40 cursor-pointer"
                    >
                      Next Page
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </>
              )}
            </div>

            {/* Right Inspector: Term Breakdown OR Student Highlights & Personal Notes */}
            <aside className="clay-card-lavender flex flex-col justify-between p-4 sm:p-5 lg:col-span-4">
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-1 rounded-full bg-white/80 p-1">
                  <button
                    type="button"
                    onClick={() => setInspectorTab('terms')}
                    className={`rounded-full py-1.5 text-xs font-extrabold cursor-pointer ${
                      inspectorTab === 'terms' ? 'bg-violet-700 text-white' : 'text-indigo-950'
                    }`}
                  >
                    Term Guide
                  </button>
                  <button
                    type="button"
                    onClick={() => setInspectorTab('notes')}
                    className={`rounded-full py-1.5 text-xs font-extrabold cursor-pointer ${
                      inspectorTab === 'notes' ? 'bg-violet-700 text-white' : 'text-indigo-950'
                    }`}
                  >
                    Highlights &amp; Notes ({annotations.length})
                  </button>
                </div>

                {inspectorTab === 'terms' ? (
                  selectedTerm ? (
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

                      <h3 className="text-lg font-black text-indigo-950">{selectedTerm.term}</h3>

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
                          How to Apply in Analysis
                        </p>
                        <p className="mt-1 leading-relaxed font-medium">
                          {selectedTerm.analysisApplication}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs font-medium text-indigo-950">
                      Tap any highlighted term in the textbook to view its Definition, Author, Year, and Analysis guide.
                    </p>
                  )
                ) : (
                  /* Highlights, Underlines & Personal Notes (Saved per Student) */
                  <div className="space-y-3">
                    <form onSubmit={handleSaveAnnotation} className="space-y-2.5 rounded-2xl bg-white/90 p-3 shadow-xs">
                      <p className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-violet-800">
                        <StickyNote className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{editingAnnotationId ? 'Edit Highlight / Note' : 'Highlight or Add Note'}</span>
                      </p>

                      {/* Highlight Colour & Underline Picker */}
                      <div className="flex flex-wrap items-center gap-1.5">
                        {HIGHLIGHT_STYLES.map((st) => (
                          <button
                            key={st.id}
                            type="button"
                            onClick={() => setActiveStyle(st.id)}
                            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-extrabold cursor-pointer ${
                              activeStyle === st.id
                                ? 'border-violet-700 ring-2 ring-violet-400'
                                : 'border-slate-300'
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
                        value={draftPassage}
                        onChange={(e) => setDraftPassage(e.target.value)}
                        placeholder="Select text on page or type/paste sentence to highlight..."
                        className="clay-input text-xs!"
                      />
                      <textarea
                        rows={2}
                        value={draftNote}
                        onChange={(e) => setDraftNote(e.target.value)}
                        placeholder="Add your personal study note (optional)..."
                        className="clay-input text-xs!"
                      />
                      <div className="flex justify-end gap-1.5">
                        {editingAnnotationId && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingAnnotationId(null);
                              setDraftPassage('');
                              setDraftNote('');
                            }}
                            className="rounded-full border border-slate-300 px-3 py-1 text-[11px] font-bold text-slate-700 cursor-pointer"
                          >
                            Cancel
                          </button>
                        )}
                        <button
                          type="submit"
                          className="inline-flex items-center gap-1 rounded-full bg-violet-700 px-3.5 py-1.5 text-[11px] font-extrabold text-white hover:bg-violet-800 cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{editingAnnotationId ? 'Update Note' : 'Save Highlight'}</span>
                        </button>
                      </div>
                    </form>

                    <ul className="max-h-56 space-y-2 overflow-y-auto pr-1" role="list">
                      {annotations.length === 0 ? (
                        <li className="text-xs text-slate-600">
                          No saved highlights yet. Select text or click &ldquo;Highlight / Note&rdquo; on any paragraph.
                        </li>
                      ) : (
                        annotations.map((ann) => {
                          const st = HIGHLIGHT_STYLES.find((s) => s.id === ann.styleId) || HIGHLIGHT_STYLES[0];
                          return (
                            <li
                              key={ann.id}
                              className="rounded-xl border border-violet-100 bg-white/90 p-2.5 text-xs space-y-1"
                            >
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
                                    onClick={() =>
                                      persistAnnotations(annotations.filter((a) => a.id !== ann.id))
                                    }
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
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  if (soundOn) playSuccessChord();
                  onCompleteItem(item, null);
                  onClose();
                }}
                className="clay-pill-purple mt-4 flex h-11 w-full items-center justify-center gap-2 text-xs font-extrabold cursor-pointer"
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
