import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Cog,
  Download,
  FileSpreadsheet,
  FileText,
  ImagePlus,
  LayoutGrid,
  Link2,
  Pause,
  Play,
  Plus,
  RotateCw,
  Search,
  Shuffle,
  Sparkles,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  playCardFlip,
  playGearOpenChime,
  playGearTickSound,
  playSuccessChord,
} from './soundEffects';
import {
  downloadFlashcardDocsTemplate,
  downloadFlashcardSheetsTemplate,
  getGoogleExportUrl,
  parseFlashcardsFromFile,
  parseFlashcardsFromText,
} from './flashcardImportParser';
import { compressAndReadImageFile } from '../utils/imageUpload';
import TopicGrid, { groupByTopic } from './TopicGrid';
import SyllabusCategoryBar from './SyllabusCategoryBar';

const DEFAULT_SET = {
  title: 'UGC-NET English and Paper 1 revision set',
  description: 'Pick a topic, then tap the card to see its meaning.',
};

function buildCogwheelPath(cx, cy, innerR, outerR, teeth = 16) {
  const pts = [];
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i += 1) {
    const a0 = i * step;
    const a1 = a0 + step * 0.25;
    const a2 = a0 + step * 0.55;
    const a3 = a0 + step * 0.8;
    pts.push(`${(cx + innerR * Math.cos(a0)).toFixed(1)},${(cy + innerR * Math.sin(a0)).toFixed(1)}`);
    pts.push(`${(cx + outerR * Math.cos(a1)).toFixed(1)},${(cy + outerR * Math.sin(a1)).toFixed(1)}`);
    pts.push(`${(cx + outerR * Math.cos(a2)).toFixed(1)},${(cy + outerR * Math.sin(a2)).toFixed(1)}`);
    pts.push(`${(cx + innerR * Math.cos(a3)).toFixed(1)},${(cy + innerR * Math.sin(a3)).toFixed(1)}`);
  }
  return `M${pts[0]} L${pts.slice(1).join(' L')} Z`;
}

const BIG_GEAR_PATH = buildCogwheelPath(100, 100, 74, 92, 18);
const SMALL_GEAR_PATH = buildCogwheelPath(70, 70, 48, 62, 12);

const SUBJECT_PRESETS = [
  'Literary Theory & Postcolonialism',
  'Cultural Studies & Posthumanism',
  'South Tamil Nadu Regional Studies',
  'Indian Writing in English',
  'Literary Criticism & Prose',
  'Research Methodology',
  'Teaching Aptitude',
  'ICT & Higher Education',
];

/** Saves when the professor leaves the box, so half-typed topics never appear in the grid. */
function TopicInput({ value, label, onSave }) {
  const [draft, setDraft] = useState(value);
  useEffect(() => setDraft(value), [value]);
  return (
    <input
      type="text"
      list="flashcard-topics"
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={() => {
        const next = draft.trim() || value;
        setDraft(next);
        if (next !== value) onSave(next);
      }}
      aria-label={label}
      className="min-h-8 w-full max-w-xs rounded-lg border border-[#343e78] bg-[#0e1234] px-2 text-xs font-bold text-white"
    />
  );
}

export default function FlashcardStudio({
  flashcards,
  flashcardSet,
  paperFilter,
  topicFilter,
  onSelectTopic,
  onUpdateSet,
  onAddFlashcard,
  onImportFlashcards,
  onUpdateFlashcard,
  onDeleteFlashcard,
  onClearAllFlashcards,
}) {
  const canEdit = Boolean(onAddFlashcard);
  const setInfo = { ...DEFAULT_SET, ...flashcardSet };
  const [notice, setNotice] = useState('');
  const [newRowId, setNewRowId] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [masteredIds, setMasteredIds] = useState([]);
  const [gearStep, setGearStep] = useState(0);
  const [gearMotionActive, setGearMotionActive] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [showNewForm, setShowNewForm] = useState(false);
  const [showImportPanel, setShowImportPanel] = useState(false);
  const [pasteImportText, setPasteImportText] = useState('');
  const [googleShareUrl, setGoogleShareUrl] = useState('');
  const [importBusy, setImportBusy] = useState(false);

  const [newCard, setNewCard] = useState({
    paper: paperFilter === 'Paper 1' ? 'Paper 1' : 'Paper 2',
    subject: 'Literary Theory & Postcolonialism',
    keyword: '',
    cue: '',
    definition: '',
    author: '',
    work: '',
    year: '',
    examTip: '',
    termImage: '',
    definitionImage: '',
  });

  // Students only see finished cards; the professor also sees the ones still being written
  const paperCards = useMemo(
    () =>
      (flashcards || []).filter(
        (c) =>
          (paperFilter === 'All' || c.paper === paperFilter) &&
          (canEdit || (c.keyword?.trim() && c.definition?.trim()))
      ),
    [canEdit, flashcards, paperFilter]
  );
  const topics = useMemo(() => groupByTopic(paperCards), [paperCards]);
  const topic = topics.some((t) => t.name === topicFilter) ? topicFilter : '';
  const topicNames = useMemo(
    () => [...new Set([...(flashcards || []).map((c) => c.subject), ...SUBJECT_PRESETS])].filter(Boolean),
    [flashcards]
  );

  const deck = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return paperCards.filter((c) => {
      if (topic && (c.subject || 'General') !== topic) return false;
      if (
        q &&
        !(c.keyword || '').toLowerCase().includes(q) &&
        !(c.definition || '').toLowerCase().includes(q) &&
        !(c.author || '').toLowerCase().includes(q) &&
        !(c.subject || '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [paperCards, searchTerm, topic]);

  const safeIndex = deck.length ? index % deck.length : 0;
  const current = deck[safeIndex] || null;

  // Automatic gentle clock-gear motion advancing portrait study rotation
  useEffect(() => {
    if (!gearMotionActive || deck.length <= 1 || showNewForm) return undefined;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return undefined;

    const id = window.setInterval(() => {
      setGearStep((s) => s + 1);
    }, 1800);
    return () => window.clearInterval(id);
  }, [gearMotionActive, deck.length, showNewForm]);

  const handleFlip = () => {
    if (soundEnabled) playCardFlip();
    setGearStep((s) => s + 1);
    setFlipped((f) => !f);
  };

  const handleNext = () => {
    setFlipped(false);
    setGearStep((prev) => {
      const next = prev + 1;
      if (soundEnabled) playGearTickSound(next);
      return next;
    });
    if (deck.length) setIndex((prev) => (prev + 1) % deck.length);
  };

  const handlePrev = () => {
    setFlipped(false);
    setGearStep((prev) => {
      const next = prev - 1;
      if (soundEnabled) playGearTickSound(next);
      return next;
    });
    if (deck.length) setIndex((prev) => (prev - 1 + deck.length) % deck.length);
  };

  const handleMastered = () => {
    if (!current) return;
    if (soundEnabled) playSuccessChord();
    setMasteredIds((prev) => (prev.includes(current.id) ? prev : [...prev, current.id]));
    handleNext();
  };

  const handleQuickAddBlankRow = () => {
    if (!onAddFlashcard) return;
    const topicPaper = topics.find((t) => t.name === topic)?.paper;
    const created = {
      id: `fc-${Date.now()}`,
      paper: topicPaper || (paperFilter === 'Paper 1' ? 'Paper 1' : 'Paper 2'),
      subject: topic || 'Literary Theory & Postcolonialism',
      keyword: '',
      cue: '',
      definition: '',
      author: '',
      work: '',
      year: '',
      examTip: '',
      termImage: '',
      definitionImage: '',
    };
    setSearchTerm('');
    setNewRowId(created.id);
    onAddFlashcard(created);
    if (soundEnabled) playGearOpenChime();
  };

  const handleSubmitNewCard = (e) => {
    e.preventDefault();
    if (!newCard.keyword.trim() || !newCard.definition.trim() || !onAddFlashcard) return;
    onAddFlashcard({
      id: `fc-${Date.now()}`,
      paper: newCard.paper,
      subject: newCard.subject.trim() || 'General',
      keyword: newCard.keyword.trim(),
      cue: newCard.cue.trim(),
      definition: newCard.definition.trim(),
      author: newCard.author.trim(),
      work: newCard.work.trim(),
      year: newCard.year.trim(),
      examTip: newCard.examTip.trim(),
      termImage: newCard.termImage,
      definitionImage: newCard.definitionImage,
    });
    if (soundEnabled) playSuccessChord();
    setNewCard({
      paper: paperFilter === 'Paper 1' ? 'Paper 1' : 'Paper 2',
      subject: 'Literary Theory & Postcolonialism',
      keyword: '',
      cue: '',
      definition: '',
      author: '',
      work: '',
      year: '',
      examTip: '',
      termImage: '',
      definitionImage: '',
    });
    setShowNewForm(false);
    setIndex(0);
    setFlipped(false);
  };

  const handleUploadCardImage = async (file, onUrl) => {
    if (!file) return;
    setNotice('Uploading image…');
    try {
      onUrl(await compressAndReadImageFile(file, 900, 0.84));
      setNotice('');
    } catch (error) {
      setNotice(error.message);
    }
  };

  const gearAngle = gearStep * 24;

  const handleSelectTopic = (name) => {
    onSelectTopic(name);
    setIndex(0);
    setFlipped(false);
    setGearStep((s) => s + 1);
    if (soundEnabled) playGearTickSound(1);
  };

  const commitImportedCards = (cards, sourceLabel) => {
    if (!cards.length) {
      setNotice('No flashcards detected. Make sure Term and Definition are included.');
      return;
    }
    if (onImportFlashcards) {
      onImportFlashcards(cards, sourceLabel);
    } else if (onAddFlashcard) {
      cards.forEach((c) => onAddFlashcard(c));
    }
    if (soundEnabled) playSuccessChord();
    setNotice(`Imported ${cards.length} flashcard${cards.length === 1 ? '' : 's'} from ${sourceLabel}!`);
    setPasteImportText('');
    setGoogleShareUrl('');
    setShowImportPanel(false);
    setIndex(0);
    setFlipped(false);
  };

  const handleImportFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setImportBusy(true);
    setNotice('Reading Google Sheets / Docs file...');
    try {
      const defaults = {
        paper: paperFilter === 'Paper 1' ? 'Paper 1' : 'Paper 2',
        subject: topic || 'Literary Theory & Postcolonialism',
      };
      const cards = await parseFlashcardsFromFile(file, defaults);
      commitImportedCards(cards, file.name);
    } catch (err) {
      setNotice(err?.message || 'Unable to parse the uploaded file.');
    } finally {
      setImportBusy(false);
    }
  };

  const handleImportPastedText = () => {
    const defaults = {
      paper: paperFilter === 'Paper 1' ? 'Paper 1' : 'Paper 2',
      subject: topic || 'Literary Theory & Postcolonialism',
    };
    const cards = parseFlashcardsFromText(pasteImportText, defaults);
    commitImportedCards(cards, 'Google Sheets / Docs Paste');
  };

  const handleFetchGoogleUrl = async () => {
    const exportUrl = getGoogleExportUrl(googleShareUrl);
    if (!exportUrl) {
      setNotice(
        'Paste a valid Google Sheets or Google Docs link (docs.google.com/spreadsheets/d/... or /document/d/...).'
      );
      return;
    }
    setImportBusy(true);
    setNotice('Fetching public Google Sheets / Docs export...');
    try {
      const resp = await fetch(exportUrl);
      if (!resp.ok) {
        throw new Error(`Google returned status ${resp.status}. Make sure link sharing is "Anyone with link can view", or Download CSV/DOCX.`);
      }
      const rawText = await resp.text();
      const defaults = {
        paper: paperFilter === 'Paper 1' ? 'Paper 1' : 'Paper 2',
        subject: topic || 'Literary Theory & Postcolonialism',
      };
      const cards = parseFlashcardsFromText(rawText, defaults);
      commitImportedCards(cards, 'Google Link');
    } catch (err) {
      setNotice(
        err?.message ||
          'Could not fetch directly (file may be private or blocked by browser CORS). Use File -> Download (.xlsx/.csv/.docx) or Copy-Paste below.'
      );
    } finally {
      setImportBusy(false);
    }
  };

  return (
    <section
      aria-labelledby="revision-heading"
      className="min-w-0 overflow-hidden rounded-[1.75rem] border border-[#881337] p-4 text-white shadow-2xl sm:p-7"
      style={{
        background:
          'linear-gradient(145deg, #1f0815 0%, #3d0b22 44%, #070c1a 100%)',
      }}
    >
      {/* 1. Inkish-Crimson + Midnight-Navy + Orange Top Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-rose-300/15 pb-4">
        <div className="flex items-center gap-3">
          <div
            className="flex h-10 w-10 items-center justify-center rounded-xl font-black text-white shadow-lg"
            style={{
              background: 'linear-gradient(135deg, #be123c 0%, #ff7a00 100%)',
              boxShadow: '0 8px 20px rgb(190 18 60 / 0.45)',
            }}
          >
            R
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-[#4c0519]/80 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-rose-100 border border-rose-400/35">
                Revision • {deck.length} Cards
              </span>
              <span className="text-[11px] font-bold text-amber-300">
                {masteredIds.length}/{deck.length} Mastered
              </span>
            </div>
            <h3 id="revision-heading" className="mt-0.5 text-lg font-extrabold tracking-tight sm:text-xl">
              Revision
            </h3>
          </div>
        </div>

        <div className="flex flex-1 flex-wrap items-center justify-end gap-2">
          <div className="relative min-w-[190px] flex-1 max-w-xs">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-rose-200"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setIndex(0);
                setFlipped(false);
              }}
              aria-label="Search flashcards for a question or keyword"
              placeholder="Search for a question or term..."
              className="min-h-10 w-full rounded-full border border-rose-400/30 bg-[#2a0b1b]/90 pl-10 pr-4 text-xs font-medium text-white placeholder:text-rose-200/70 focus:border-[#ff7a00] focus:outline-none"
            />
          </div>

          {canEdit && (
            <>
              <button
                type="button"
                onClick={() => setShowImportPanel((s) => !s)}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-amber-400/45 bg-[#3f1125] px-3.5 py-2 text-xs font-extrabold text-amber-100 shadow hover:bg-[#591532] cursor-pointer"
              >
                <FileSpreadsheet className="h-4 w-4 text-[#ff7a00]" aria-hidden="true" />
                <span>Import Sheets / Docs</span>
              </button>

              <button
                type="button"
                onClick={() => setShowNewForm((s) => !s)}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-full px-4 py-2 text-xs font-extrabold text-white shadow-md hover:brightness-110 cursor-pointer"
                style={{
                  background: 'linear-gradient(135deg, #be123c 0%, #ff7a00 100%)',
                }}
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Add Flashcard</span>
              </button>
            </>
          )}

          {canEdit && deck.length > 0 && (
            <button
              type="button"
              onClick={() => {
                if (!window.confirm(`Remove all ${flashcards.length} flashcards for every student?`)) return;
                onClearAllFlashcards();
                setIndex(0);
                setFlipped(false);
              }}
              aria-label="Remove all flashcards"
              title="Clear flashcard deck"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-[#d93025] text-white shadow hover:bg-rose-600 cursor-pointer"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Editable Set Title & Description Banner */}
      {canEdit ? (
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <input
            type="text"
            value={setInfo.title}
            onChange={(e) => onUpdateSet({ ...setInfo, title: e.target.value })}
            aria-label="Flashcard set title"
            className="rounded-xl border border-rose-400/30 bg-[#250a18]/90 px-4 py-2.5 text-sm font-bold text-white focus:border-[#ff7a00] focus:outline-none"
          />
          <input
            type="text"
            value={setInfo.description}
            onChange={(e) => onUpdateSet({ ...setInfo, description: e.target.value })}
            aria-label="Flashcard set description"
            placeholder="Add a description..."
            className="rounded-xl border border-rose-400/30 bg-[#250a18]/90 px-4 py-2.5 text-xs font-medium text-rose-100 placeholder:text-rose-200/60 focus:border-[#ff7a00] focus:outline-none"
          />
        </div>
      ) : (
        <div className="mt-5">
          <p className="text-sm font-bold">{setInfo.title}</p>
          <p className="mt-0.5 text-xs text-rose-200">{setInfo.description}</p>
        </div>
      )}

      {notice && (
        <p role="status" className="mt-3 rounded-xl border border-amber-400/35 bg-[#360f1e] px-3.5 py-2 text-xs font-bold text-amber-200">
          {notice}
        </p>
      )}

      {paperFilter !== 'Paper 1' && (
        <div className="mt-4">
          <SyllabusCategoryBar
            darkTheme
            selectedCategory={topic}
            onSelectCategory={onSelectTopic}
          />
        </div>
      )}

      {/* Google Sheets & Google Docs Flashcard Upload Studio */}
      {canEdit && showImportPanel && (
        <div className="mt-5 space-y-4 rounded-2xl border border-rose-400/40 bg-[#1a0713]/95 p-5 shadow-xl">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h4 className="flex items-center gap-2 text-sm font-extrabold text-white">
                <FileSpreadsheet className="h-4 w-4 text-[#ff7a00]" aria-hidden="true" />
                <span>Upload Flashcards from Google Sheets or Google Docs</span>
              </h4>
              <p className="mt-0.5 text-xs text-rose-200/90">
                Upload exported <strong>.xlsx / .csv / .docx / .txt</strong> files, paste rows straight from Google Sheets or Docs, or fetch a shared Google link.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowImportPanel(false)}
              aria-label="Close Google Sheets and Docs import panel"
              className="rounded-full p-1 text-rose-200 hover:bg-rose-900/50 cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {/* Row 1: File Upload & Template Downloads */}
          <div className="flex flex-wrap items-center gap-2.5">
            <label
              className="inline-flex min-h-10 items-center gap-2 rounded-full px-4 py-2 text-xs font-extrabold text-white shadow cursor-pointer"
              style={{ background: 'linear-gradient(135deg, #be123c 0%, #ff7a00 100%)' }}
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{importBusy ? 'Importing...' : 'Choose Sheets (.xlsx/.csv) or Docs (.docx/.txt)'}</span>
              <input
                type="file"
                accept=".xlsx,.xls,.csv,.tsv,.docx,.txt,.md"
                onChange={handleImportFile}
                className="sr-only"
              />
            </label>

            <button
              type="button"
              onClick={downloadFlashcardSheetsTemplate}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-rose-400/35 bg-[#2d0c1d] px-3.5 py-2 text-xs font-bold text-rose-100 hover:bg-[#46132d] cursor-pointer"
            >
              <Download className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
              <span>Google Sheets Template (.xlsx)</span>
            </button>

            <button
              type="button"
              onClick={downloadFlashcardDocsTemplate}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-rose-400/35 bg-[#2d0c1d] px-3.5 py-2 text-xs font-bold text-rose-100 hover:bg-[#46132d] cursor-pointer"
            >
              <FileText className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
              <span>Google Docs Format (.txt)</span>
            </button>
          </div>

          {/* Row 2: Direct Google Sheets / Google Docs Copy-Paste Box */}
          <div className="space-y-2">
            <label htmlFor="paste-sheets-docs" className="block text-xs font-bold text-rose-100">
              Or Copy &amp; Paste directly from Google Sheets (cells) or Google Docs (<code className="text-amber-300">Term: ... / Definition: ...</code> or <code className="text-amber-300">Term | Definition</code>):
            </label>
            <textarea
              id="paste-sheets-docs"
              rows={4}
              value={pasteImportText}
              onChange={(e) => setPasteImportText(e.target.value)}
              placeholder={`Term: Ecofeminism\nDefinition: Connects the exploitation of nature with patriarchal oppression.\nAuthor: Vandana Shiva\nWork: Staying Alive\nYear: 1988\nTip: Link with Karisal Seemai & Green Studies\n\n— OR paste rows copied from Google Sheets —`}
              className="w-full rounded-xl border border-rose-400/30 bg-[#0d1022] px-3.5 py-2.5 text-xs text-white placeholder:text-rose-200/45 focus:border-[#ff7a00] focus:outline-none"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex min-w-0 flex-1 items-center gap-2">
                <Link2 className="h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
                <input
                  type="url"
                  value={googleShareUrl}
                  onChange={(e) => setGoogleShareUrl(e.target.value)}
                  placeholder="Optional: Paste public Google Sheets / Docs URL..."
                  className="min-h-9 w-full rounded-full border border-rose-400/30 bg-[#0d1022] px-3.5 py-1.5 text-xs text-white placeholder:text-rose-200/45 focus:border-[#ff7a00] focus:outline-none"
                />
                <button
                  type="button"
                  disabled={importBusy || !googleShareUrl.trim()}
                  onClick={handleFetchGoogleUrl}
                  className="shrink-0 rounded-full bg-[#3f1125] px-3.5 py-1.5 text-xs font-bold text-amber-200 border border-amber-400/35 hover:bg-[#5c1635] disabled:opacity-50 cursor-pointer"
                >
                  Fetch Link
                </button>
              </div>

              <button
                type="button"
                disabled={!pasteImportText.trim()}
                onClick={handleImportPastedText}
                className="rounded-full bg-[#ff7a00] px-4 py-2 text-xs font-extrabold text-white shadow hover:brightness-110 disabled:opacity-50 cursor-pointer"
              >
                Import Pasted Cards
              </button>
            </div>
          </div>
        </div>
      )}

      <datalist id="flashcard-topics">
        {topicNames.map((name) => (
          <option key={name} value={name} />
        ))}
      </datalist>

      {/* Topic rectangles */}
      <div className="mt-6">
        <h4 className="mb-3 text-sm font-extrabold">Choose a topic</h4>
        <TopicGrid
          kind="card"
          topics={topics}
          total={paperCards.length}
          selected={topic}
          onSelect={handleSelectTopic}
        />
      </div>

      {/* Quick Create Flashcard Form (when "+ Add Flashcard" clicked) */}
      {canEdit && showNewForm && (
        <form
          onSubmit={handleSubmitNewCard}
          className="mt-5 grid gap-3 rounded-2xl border border-[#3e498e] bg-[#171c43] p-5 sm:grid-cols-2"
        >
          <div className="flex items-center justify-between sm:col-span-2">
            <h4 className="text-sm font-extrabold text-indigo-100">
              Create New Portrait Revision Flashcard
            </h4>
            <button
              type="button"
              onClick={() => setShowNewForm(false)}
              aria-label="Close new flashcard form"
              className="rounded-full p-1 text-indigo-300 hover:bg-[#272f66] cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <select
            value={newCard.paper}
            onChange={(e) => setNewCard((p) => ({ ...p, paper: e.target.value }))}
            aria-label="Paper"
            className="rounded-xl border border-[#343e78] bg-[#0e1234] px-3 py-2 text-xs font-bold text-white"
          >
            <option value="Paper 1">Paper 1</option>
            <option value="Paper 2">Paper 2</option>
          </select>

          <input
            type="text"
            list="flashcard-topics"
            value={newCard.subject}
            onChange={(e) => setNewCard((p) => ({ ...p, subject: e.target.value }))}
            aria-label="Topic"
            placeholder="Topic (choose or type a new one)"
            className="rounded-xl border border-[#343e78] bg-[#0e1234] px-3 py-2 text-xs font-bold text-white placeholder:text-indigo-300/60"
          />

          <input
            type="text"
            required
            value={newCard.keyword}
            onChange={(e) => setNewCard((p) => ({ ...p, keyword: e.target.value }))}
            placeholder="Enter Term / Keyword * (e.g., Ecofeminism)"
            className="rounded-xl border border-[#343e78] bg-[#0e1234] px-3.5 py-2.5 text-xs font-semibold text-white placeholder:text-indigo-300/60"
          />

          <input
            type="text"
            value={newCard.cue}
            onChange={(e) => setNewCard((p) => ({ ...p, cue: e.target.value }))}
            placeholder="Short front cue (optional)"
            className="rounded-xl border border-[#343e78] bg-[#0e1234] px-3.5 py-2.5 text-xs font-semibold text-white placeholder:text-indigo-300/60"
          />

          <textarea
            rows={3}
            required
            value={newCard.definition}
            onChange={(e) => setNewCard((p) => ({ ...p, definition: e.target.value }))}
            placeholder="Enter Definition * (explanation & analysis notes)"
            className="rounded-xl border border-[#343e78] bg-[#0e1234] px-3.5 py-2.5 text-xs font-medium text-white placeholder:text-indigo-300/60 sm:col-span-2"
          />

          <input
            type="text"
            value={newCard.author}
            onChange={(e) => setNewCard((p) => ({ ...p, author: e.target.value }))}
            placeholder="Author / Theorist"
            className="rounded-xl border border-[#343e78] bg-[#0e1234] px-3.5 py-2 text-xs text-white placeholder:text-indigo-300/60"
          />

          <input
            type="text"
            value={newCard.work}
            onChange={(e) => setNewCard((p) => ({ ...p, work: e.target.value }))}
            placeholder="Book / Work Title"
            className="rounded-xl border border-[#343e78] bg-[#0e1234] px-3.5 py-2 text-xs text-white placeholder:text-indigo-300/60"
          />

          <input
            type="text"
            value={newCard.year}
            onChange={(e) => setNewCard((p) => ({ ...p, year: e.target.value }))}
            placeholder="Publication Year"
            className="rounded-xl border border-[#343e78] bg-[#0e1234] px-3.5 py-2 text-xs text-white placeholder:text-indigo-300/60"
          />

          <label className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-[#4957a3] bg-[#0e1234] px-3 py-2 text-xs font-bold text-indigo-200 hover:border-[#6e7dff] cursor-pointer">
            <ImagePlus className="h-4 w-4 text-indigo-400" aria-hidden="true" />
            <span>{newCard.termImage ? 'Term Image Attached ✓' : 'Upload Term Image'}</span>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = '';
                handleUploadCardImage(f, (url) => setNewCard((p) => ({ ...p, termImage: url })));
              }}
              className="sr-only"
            />
          </label>

          <input
            type="text"
            value={newCard.examTip}
            onChange={(e) => setNewCard((p) => ({ ...p, examTip: e.target.value }))}
            placeholder="Exam tip / How to apply in UGC-NET analysis"
            className="rounded-xl border border-[#343e78] bg-[#0e1234] px-3.5 py-2 text-xs text-white placeholder:text-indigo-300/60 sm:col-span-2"
          />

          <div className="flex justify-end gap-2 sm:col-span-2">
            <button
              type="button"
              onClick={() => setShowNewForm(false)}
              className="rounded-full bg-[#242b57] px-4 py-2 text-xs font-bold text-indigo-100 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-full bg-[#4255ff] px-5 py-2 text-xs font-extrabold text-white shadow cursor-pointer"
            >
              Save to Deck
            </button>
          </div>
        </form>
      )}

      {/* 2. Portrait-Mode Flashcard Stage Framed by Moving Mechanical Inkish-Red & Orange Gears */}
      <div
        className="relative mt-6 overflow-hidden rounded-3xl border border-rose-400/30 px-4 py-7 sm:px-8"
        style={{
          background:
            'radial-gradient(circle at 50% 30%, rgb(190 18 60 / 0.28) 0%, rgb(17 12 34 / 0.96) 65%, #070c1a 100%)',
        }}
      >
        {/* Top Stage Gear Controls */}
        <div className="relative z-20 mb-5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-bold text-rose-100">
            <motion.span
              animate={{ rotate: gearAngle }}
              transition={{ type: 'spring', stiffness: 180, damping: 18 }}
              className="inline-flex text-[#ff7a00]"
            >
              <Cog className="h-4 w-4" aria-hidden="true" />
            </motion.span>
            <span>Portrait Gear Revision Card — Tap card to flip</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setGearMotionActive((g) => !g)}
              aria-label={gearMotionActive ? 'Pause moving gear motion' : 'Start moving gear motion'}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-bold cursor-pointer ${
                gearMotionActive
                  ? 'bg-[#be123c] text-white shadow'
                  : 'border border-rose-400/35 bg-[#2a0b1b] text-rose-100'
              }`}
            >
              {gearMotionActive ? (
                <Pause className="h-3 w-3" aria-hidden="true" />
              ) : (
                <Play className="h-3 w-3" aria-hidden="true" />
              )}
              <span>{gearMotionActive ? 'Gear Moving' : 'Gear Paused'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                const next = !soundEnabled;
                setSoundEnabled(next);
                if (next) playGearTickSound(0);
              }}
              aria-label={soundEnabled ? 'Mute gear sound' : 'Enable gear sound'}
              className="inline-flex items-center gap-1.5 rounded-full border border-rose-400/35 bg-[#2a0b1b] px-3 py-1.5 text-[11px] font-bold text-rose-100 hover:bg-[#421028] cursor-pointer"
            >
              {soundEnabled ? (
                <Volume2 className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
              ) : (
                <VolumeX className="h-3.5 w-3.5 text-rose-300" aria-hidden="true" />
              )}
              <span>{soundEnabled ? 'Gear Sound' : 'Muted'}</span>
            </button>
          </div>
        </div>

        {/* Interlocking Rotating Inkish-Red & Orange Cogwheels Behind the Portrait Card */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden opacity-50"
        >
          <motion.svg
            viewBox="0 0 200 200"
            className="h-64 w-64 -translate-x-28 -translate-y-8 text-[#6e0e2a] sm:h-80 sm:w-80 sm:-translate-x-36"
            animate={{ rotate: gearAngle }}
            transition={{ type: 'spring', stiffness: 160, damping: 18 }}
          >
            <path d={BIG_GEAR_PATH} fill="currentColor" stroke="#fb7185" strokeWidth="2" />
            <circle cx="100" cy="100" r="46" fill="#180814" stroke="#fb7185" strokeWidth="2" />
            <circle cx="100" cy="100" r="14" fill="#ff7a00" />
          </motion.svg>

          <motion.svg
            viewBox="0 0 140 140"
            className="h-44 w-44 translate-x-28 translate-y-12 text-[#521426] sm:h-56 sm:w-56 sm:translate-x-40"
            animate={{ rotate: -gearAngle * 1.35 }}
            transition={{ type: 'spring', stiffness: 160, damping: 18 }}
          >
            <path d={SMALL_GEAR_PATH} fill="currentColor" stroke="#ff7a00" strokeWidth="2" />
            <circle cx="70" cy="70" r="28" fill="#180814" stroke="#ff7a00" strokeWidth="2" />
            <circle cx="70" cy="70" r="9" fill="#fbbf24" />
          </motion.svg>
        </div>

        {current ? (
          <div className="relative z-10 flex flex-col items-center">
            {/* MOBILE-FIRST PORTRAIT 3D FLIP FLASHCARD (Touch Swipe + Tap-to-Flip) */}
            <div
              style={{ perspective: '1200px' }}
              className="mx-auto w-full max-w-[340px]"
              onTouchStart={(e) => {
                e.currentTarget.dataset.touchX = String(e.touches[0]?.clientX ?? '');
              }}
              onTouchEnd={(e) => {
                const startX = Number(e.currentTarget.dataset.touchX);
                const endX = e.changedTouches[0]?.clientX;
                if (!Number.isFinite(startX) || !Number.isFinite(endX)) return;
                const delta = endX - startX;
                if (delta < -48) handleNext();
                else if (delta > 48) handlePrev();
              }}
            >
              <motion.div
                role="button"
                tabIndex={0}
                onClick={handleFlip}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleFlip();
                  }
                }}
                animate={{ rotateY: flipped ? 180 : 0 }}
                transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
                style={{ transformStyle: 'preserve-3d' }}
                className="relative aspect-[3/4] min-h-[380px] w-full cursor-pointer select-none sm:min-h-[420px]"
                aria-label={`Mobile portrait flashcard: ${current.keyword}. Tap to flip or swipe left/right.`}
              >
                {/* Portrait Front Face: Vibrant Inkish Crimson-Red Blended with Website Orange */}
                <div
                  style={{
                    backfaceVisibility: 'hidden',
                    background:
                      'linear-gradient(155deg, #881337 0%, #be123c 48%, #ea580c 100%)',
                    boxShadow:
                      '0 24px 50px rgb(136 19 55 / 0.55), inset 0 1px 1px rgb(255 255 255 / 0.35)',
                  }}
                  className={`absolute inset-0 flex flex-col justify-between rounded-[1.5rem] border-2 border-rose-300/60 p-5 ${
                    flipped ? 'pointer-events-none' : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="rounded-full bg-[#070c1a]/55 px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-amber-200 backdrop-blur-xs">
                      {current.paper} • {current.subject}
                    </span>

                    {onDeleteFlashcard && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteFlashcard(current.id);
                          setFlipped(false);
                        }}
                        aria-label={`Remove ${current.keyword}`}
                        title="Remove card"
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-black/30 text-rose-100 hover:bg-black/60 hover:text-white cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>

                  <div className="my-auto flex flex-col items-center space-y-3 text-center">
                    {current.termImage && (
                      <img
                        src={current.termImage}
                        alt={current.keyword}
                        className="h-28 w-full rounded-xl border border-amber-200/50 object-cover shadow"
                      />
                    )}
                    <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-amber-200">
                      Exam Term
                    </p>
                    <h4 className="text-2xl font-black leading-tight text-white drop-shadow-sm sm:text-3xl">
                      {current.keyword || 'New card'}
                    </h4>
                    <p className="text-xs font-medium leading-relaxed text-rose-50/90">
                      {current.cue}
                    </p>
                  </div>

                  <div className="flex items-center justify-between border-t border-white/20 pt-3 text-[11px] font-bold text-rose-50">
                    <span>
                      Card {safeIndex + 1} / {deck.length}
                    </span>
                    <span className="inline-flex items-center gap-1 text-amber-200">
                      <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                      Tap to flip
                    </span>
                  </div>
                </div>

                {/* Portrait Back Face: Deep Wine-Crimson Blended into Website Midnight Navy */}
                <div
                  style={{
                    backfaceVisibility: 'hidden',
                    transform: 'rotateY(180deg)',
                    background:
                      'linear-gradient(155deg, #4c0519 0%, #881337 52%, #070c1a 100%)',
                    boxShadow: '0 24px 50px rgb(7 12 26 / 0.65)',
                  }}
                  className="absolute inset-0 flex flex-col justify-between overflow-y-auto rounded-[1.5rem] border-2 border-[#ff7a00]/80 p-5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
                      {current.keyword}
                    </span>
                    <span className="rounded-full bg-[#ff7a00]/25 border border-[#ff7a00]/50 px-2.5 py-0.5 font-mono text-[11px] font-bold text-amber-200">
                      {current.year || current.paper}
                    </span>
                  </div>

                  <div className="my-3 space-y-3 text-left">
                    {current.definitionImage && (
                      <img
                        src={current.definitionImage}
                        alt={`${current.keyword} diagram`}
                        className="h-24 w-full rounded-xl border border-amber-300/35 object-cover"
                      />
                    )}
                    <p className="text-sm font-semibold leading-relaxed text-white">
                      {current.definition}
                    </p>
                    {(current.author || current.work) && (
                      <p className="rounded-xl bg-[#070c1a]/75 px-3 py-2 text-xs text-rose-100 border border-rose-400/30">
                        <strong className="text-amber-300">Author and book:</strong>{' '}
                        {current.author}
                        {current.author && current.work ? ', ' : ''}
                        <em>{current.work}</em>
                      </p>
                    )}
                    {current.examTip && (
                      <p className="rounded-xl bg-[#ff7a00]/15 border border-[#ff7a00]/40 px-3 py-2 text-xs leading-relaxed text-amber-100">
                        <Sparkles className="me-1 inline h-3.5 w-3.5 text-[#ff7a00]" aria-hidden="true" />
                        <strong>Application:</strong> {current.examTip}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between border-t border-white/15 pt-3 text-[11px] font-bold text-rose-100">
                    <span>Tap to flip back</span>
                    {masteredIds.includes(current.id) && (
                      <span className="text-emerald-300">✓ Mastered</span>
                    )}
                  </div>
                </div>
              </motion.div>
            </div>

            {/* Portrait Deck Navigation Bar */}
            <div className="mt-5 grid w-full max-w-[340px] grid-cols-2 gap-2 sm:flex sm:max-w-none sm:flex-wrap sm:items-center sm:justify-center">
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Previous flashcard"
                className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full border border-rose-400/40 bg-[#2d0c1d] px-4 text-xs font-extrabold text-white hover:bg-[#be123c] cursor-pointer sm:w-11 sm:px-0"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                <span className="sm:sr-only">Prev</span>
              </button>

              <button
                type="button"
                onClick={handleNext}
                aria-label="Rotate gear to next flashcard"
                className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full border border-rose-400/40 bg-[#2d0c1d] px-4 text-xs font-extrabold text-white hover:bg-[#be123c] cursor-pointer"
              >
                <span>Next Card</span>
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setFlipped(false);
                  setGearStep((s) => s + 2);
                  if (soundEnabled) playGearTickSound(1);
                  if (deck.length) setIndex(Math.floor(Math.random() * deck.length));
                }}
                className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full border border-rose-400/40 bg-[#2d0c1d] px-3.5 text-xs font-bold text-rose-100 hover:bg-[#4c0519] cursor-pointer"
              >
                <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Shuffle</span>
              </button>

              <button
                type="button"
                onClick={handleMastered}
                className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full bg-emerald-600 px-4 text-xs font-extrabold text-white hover:bg-emerald-500 cursor-pointer"
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                <span>Got It!</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="relative z-10 py-10 text-center">
            <p className="text-sm font-bold text-rose-200">
              {canEdit
                ? 'No flashcards here yet. Use “Add a card” or “Import Sheets / Docs” below.'
                : 'No flashcards here yet.'}
            </p>
          </div>
        )}
      </div>

      {/* 3. Topic Rectangles Grid for Flashcards */}
      {deck.length > 0 && (
        <div className="mt-7">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <LayoutGrid className="h-4 w-4 text-indigo-300" aria-hidden="true" />
              <h4 className="text-sm font-extrabold text-white">
                {topic || 'All topics'} ({deck.length})
              </h4>
            </div>
            <span className="text-[11px] font-medium text-indigo-300">
              Choose a card to open it above
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {deck.map((card, i) => {
              const isSelected = safeIndex === i;
              return (
                <div
                  key={`grid-${card.id}`}
                  onClick={() => {
                    setIndex(i);
                    setFlipped(false);
                    setGearStep((s) => s + 1);
                    if (soundEnabled) playGearTickSound(i);
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setIndex(i);
                      setFlipped(false);
                    }
                  }}
                  className={`flex flex-col justify-between rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
                    isSelected
                      ? 'border-[#ff7a00] bg-gradient-to-br from-[#881337] to-[#be123c] ring-2 ring-[#ff7a00]/60 shadow-lg'
                      : i % 3 === 0
                      ? 'border-rose-400/30 bg-[#360c1f]/90 hover:border-[#fb7185] hover:bg-[#4c0f2b]'
                      : i % 3 === 1
                      ? 'border-orange-400/30 bg-[#31131b]/90 hover:border-[#ff7a00] hover:bg-[#471b24]'
                      : 'border-fuchsia-400/30 bg-[#230e29]/90 hover:border-rose-300 hover:bg-[#38143b]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="rounded-md bg-black/35 px-2 py-0.5 text-[10px] font-extrabold text-amber-200">
                      {card.paper} • {card.subject}
                    </span>
                    {onDeleteFlashcard && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteFlashcard(card.id);
                        }}
                        aria-label={`Remove ${card.keyword} from grid`}
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#232957] text-rose-300 hover:bg-rose-600 hover:text-white cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>

                  <div className="mt-2.5">
                    <p className="text-sm font-extrabold text-white">{card.keyword || 'New card'}</p>
                    <p className="mt-1 line-clamp-2 text-xs text-indigo-200/85">
                      {card.definition}
                    </p>
                  </div>

                  <p className="mt-2.5 font-mono text-[10px] text-indigo-300">
                    {card.author} {card.year ? `(${card.year})` : ''}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 4. Quizlet-Style Editable Set Rows (Numbered Rectangles with Image Boxes + TERM / DEFINITION + Add & Remove) */}
      {canEdit && (
        <div className="mt-8 border-t border-[#222854] pt-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h4 className="text-sm font-extrabold text-white">
                Edit &amp; Manage Flashcard Set ({deck.length})
              </h4>
              <p className="text-xs text-indigo-300">
                Type in any row to change it. Changes save by themselves and reach every student.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleQuickAddBlankRow}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#242b5c] px-4 py-2 text-xs font-extrabold text-white border border-[#3a4488] hover:bg-[#4255ff] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add Row</span>
              </button>
            </div>
          </div>

          <div className="space-y-4">
            {deck.map((card, rowIdx) => (
              <div
                key={card.id}
                className="rounded-2xl border border-rose-400/30 bg-[#2a0c1c]/90 p-4 shadow-md"
              >
                {/* Row Header */}
                <div className="mb-3 flex items-center justify-between border-b border-rose-300/15 pb-2">
                  <span className="font-mono text-sm font-extrabold text-amber-300">
                    {rowIdx + 1}
                  </span>

                  <div className="me-auto ms-3 flex min-w-0 flex-1 flex-wrap items-center gap-2">
                    <select
                      value={card.paper}
                      onChange={(e) => onUpdateFlashcard(card.id, { paper: e.target.value })}
                      aria-label={`Paper for card ${rowIdx + 1}`}
                      className="min-h-8 rounded-lg border border-rose-400/30 bg-[#140712] px-2 text-xs font-bold text-white"
                    >
                      <option value="Paper 1">Paper 1</option>
                      <option value="Paper 2">Paper 2</option>
                    </select>
                    <TopicInput
                      value={card.subject}
                      label={`Topic for card ${rowIdx + 1}`}
                      onSave={(subject) => onUpdateFlashcard(card.id, { subject })}
                    />
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setIndex(rowIdx);
                        setFlipped(false);
                        setGearStep((s) => s + 1);
                        if (soundEnabled) playGearOpenChime();
                      }}
                      title="Load this card into Portrait Gear Stage"
                      className="rounded-lg bg-[#4c1029] px-2.5 py-1 text-[11px] font-bold text-amber-200 hover:bg-[#be123c] hover:text-white cursor-pointer"
                    >
                        Open card
                    </button>
                    {onDeleteFlashcard && (
                      <button
                        type="button"
                        onClick={() => onDeleteFlashcard(card.id)}
                        aria-label={`Delete card ${rowIdx + 1}: ${card.keyword}`}
                        className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#252d63] text-rose-300 hover:bg-[#d93025] hover:text-white cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Quizlet Row Body: Left Term Image Box + TERM + DEFINITION + Right Def Image Box */}
                <div className="grid items-start gap-3 md:grid-cols-[84px_1fr_1fr_84px]">
                  {/* Left Image Drop Box (Term Image) */}
                  <label className="flex h-20 w-full cursor-pointer flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-[#3b4684] bg-[#101438] text-[11px] font-bold text-indigo-200 hover:border-[#6878ff]">
                    {card.termImage ? (
                      <img
                        src={card.termImage}
                        alt={card.keyword}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <>
                        <ImagePlus className="h-4 w-4 text-indigo-300" aria-hidden="true" />
                        <span className="mt-1">Image</span>
                      </>
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        e.target.value = '';
                        handleUploadCardImage(
                          f,
                          (url) => onUpdateFlashcard && onUpdateFlashcard(card.id, { termImage: url })
                        );
                      }}
                      className="sr-only"
                    />
                  </label>

                  {/* TERM Input */}
                  <div>
                    <input
                      type="text"
                      value={card.keyword}
                      onChange={(e) =>
                        onUpdateFlashcard &&
                        onUpdateFlashcard(card.id, { keyword: e.target.value })
                      }
                      placeholder="Enter term"
                      autoFocus={card.id === newRowId}
                      aria-label={`Term for card ${rowIdx + 1}`}
                      className="w-full rounded-xl border border-[#2f3973] bg-[#0d1032] px-3.5 py-2.5 text-sm font-semibold text-white placeholder:text-indigo-300/60 focus:border-[#5a6cff] focus:outline-none"
                    />
                    <span className="mt-1 block text-[10px] font-extrabold uppercase tracking-wider text-indigo-300">
                      TERM
                    </span>
                  </div>

                  {/* DEFINITION Input */}
                  <div>
                    <textarea
                      rows={3}
                      value={card.definition}
                      onChange={(e) =>
                        onUpdateFlashcard &&
                        onUpdateFlashcard(card.id, { definition: e.target.value })
                      }
                      placeholder="Enter definition"
                      aria-label={`Definition for card ${rowIdx + 1}`}
                      className="w-full rounded-xl border border-[#2f3973] bg-[#0d1032] px-3.5 py-2.5 text-sm font-medium text-white placeholder:text-indigo-300/60 focus:border-[#5a6cff] focus:outline-none"
                    />
                    <span className="mt-1 block text-[10px] font-extrabold uppercase tracking-wider text-indigo-300">
                      DEFINITION
                    </span>
                  </div>

                  {/* Right Image Drop Box (Definition Diagram Image) */}
                  <label className="flex h-20 w-full cursor-pointer flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-[#3b4684] bg-[#101438] text-[11px] font-bold text-indigo-200 hover:border-[#6878ff]">
                    {card.definitionImage ? (
                      <img
                        src={card.definitionImage}
                        alt={`${card.keyword} definition diagram`}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <>
                        <ImagePlus className="h-4 w-4 text-indigo-300" aria-hidden="true" />
                        <span className="mt-1">Image</span>
                      </>
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        e.target.value = '';
                        handleUploadCardImage(
                          f,
                          (url) =>
                            onUpdateFlashcard &&
                            onUpdateFlashcard(card.id, { definitionImage: url })
                        );
                      }}
                      className="sr-only"
                    />
                  </label>
                </div>
              </div>
            ))}
          </div>

          {/* Centered Bottom "+ Add a card" Pill Matching Quizlet Screenshot */}
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={handleQuickAddBlankRow}
              className="inline-flex min-h-11 items-center gap-2 rounded-full px-8 py-2.5 text-sm font-extrabold text-white shadow-lg transition-transform hover:scale-[1.02] cursor-pointer"
              style={{ background: 'linear-gradient(135deg, #be123c 0%, #ff7a00 100%)' }}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Add a card</span>
            </button>
            <button
              type="button"
              onClick={() => setShowImportPanel(true)}
              className="inline-flex min-h-11 items-center gap-2 rounded-full border border-amber-400/45 bg-[#360d20] px-6 py-2.5 text-sm font-extrabold text-amber-100 hover:bg-[#521431] cursor-pointer"
            >
              <FileSpreadsheet className="h-4 w-4 text-[#ff7a00]" aria-hidden="true" />
              <span>Upload Google Sheets / Docs</span>
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
