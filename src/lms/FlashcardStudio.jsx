import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Layers,
  Plus,
  RotateCw,
  Shuffle,
  Sparkles,
} from 'lucide-react';
import { playCardFlip, playSuccessChord } from './soundEffects';

export default function FlashcardStudio({
  flashcards,
  paperFilter,
  isInstructor,
  onAddFlashcard,
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [masteredIds, setMasteredIds] = useState([]);
  const [showCreate, setShowCreate] = useState(false);

  const [newCard, setNewCard] = useState({
    paper: 'Paper 2',
    subject: 'Literary Theory & Postcolonialism',
    keyword: '',
    cue: '',
    definition: '',
    author: '',
    work: '',
    year: '',
    examTip: '',
  });

  const deck = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return flashcards.filter((c) => {
      if (paperFilter !== 'All' && c.paper !== paperFilter) return false;
      if (
        q &&
        !c.keyword.toLowerCase().includes(q) &&
        !c.author.toLowerCase().includes(q) &&
        !c.subject.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [flashcards, paperFilter, searchTerm]);

  const safeIndex = deck.length ? index % deck.length : 0;
  const current = deck[safeIndex];

  const handleFlip = () => {
    playCardFlip();
    setFlipped((f) => !f);
  };

  const handleNext = () => {
    setFlipped(false);
    setIndex((prev) => (prev + 1) % Math.max(1, deck.length));
  };

  const handlePrev = () => {
    setFlipped(false);
    setIndex((prev) => (prev - 1 + Math.max(1, deck.length)) % Math.max(1, deck.length));
  };

  const handleMastered = () => {
    if (!current) return;
    playSuccessChord();
    setMasteredIds((prev) => (prev.includes(current.id) ? prev : [...prev, current.id]));
    handleNext();
  };

  const handleAddSubmit = (e) => {
    e.preventDefault();
    if (!newCard.keyword.trim() || !newCard.definition.trim()) return;
    onAddFlashcard({
      id: `fc-${Date.now()}`,
      paper: newCard.paper,
      subject: newCard.subject,
      keyword: newCard.keyword.trim(),
      cue: newCard.cue.trim() || 'High-Yield Exam Keyword',
      definition: newCard.definition.trim(),
      author: newCard.author.trim() || 'Core Theorist',
      work: newCard.work.trim() || 'Primary Text',
      year: newCard.year.trim() || '—',
      examTip: newCard.examTip.trim() || 'Review definition and pair with author/year for MCQs.',
    });
    setNewCard({
      paper: 'Paper 2',
      subject: 'Literary Theory & Postcolonialism',
      keyword: '',
      cue: '',
      definition: '',
      author: '',
      work: '',
      year: '',
      examTip: '',
    });
    setShowCreate(false);
  };

  return (
    <section aria-labelledby="flashcards-heading" className="clay-card min-w-0 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Layers className="h-5 w-5 text-violet-700" aria-hidden="true" />
            <h3 id="flashcards-heading" className="text-base font-extrabold text-indigo-950">
              Flashcards &amp; Keyword Revision Tool
            </h3>
          </div>
          <p className="text-xs text-slate-500">
            Click card to flip for definition, author, year, book &amp; exam tips ({masteredIds.length}/
            {flashcards.length} mastered)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setIndex(0);
              setFlipped(false);
            }}
            aria-label="Filter flashcards by keyword or author"
            placeholder="Filter keyword..."
            className="clay-input min-h-9! w-40! rounded-full! py-1.5! text-xs!"
          />
          {isInstructor && (
            <button
              type="button"
              onClick={() => setShowCreate((s) => !s)}
              className="inline-flex items-center gap-1 rounded-full bg-violet-100 px-3 py-1.5 text-xs font-extrabold text-violet-800 hover:bg-violet-200 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add Flashcard
            </button>
          )}
        </div>
      </div>

      {/* Professor Inline Flashcard Creator */}
      {isInstructor && showCreate && (
        <form
          onSubmit={handleAddSubmit}
          className="mt-4 grid gap-3 rounded-2xl bg-violet-50 p-4 border border-violet-200 sm:grid-cols-2"
        >
          <select
            value={newCard.paper}
            onChange={(e) => setNewCard((p) => ({ ...p, paper: e.target.value }))}
            aria-label="Flashcard paper"
            className="clay-input min-h-10! py-1.5! text-xs!"
          >
            <option value="Paper 1">Paper 1</option>
            <option value="Paper 2">Paper 2</option>
          </select>
          <input
            type="text"
            required
            value={newCard.keyword}
            onChange={(e) => setNewCard((p) => ({ ...p, keyword: e.target.value }))}
            placeholder="Keyword (e.g., Ecofeminism)"
            className="clay-input min-h-10! py-1.5! text-xs!"
          />
          <input
            type="text"
            required
            value={newCard.definition}
            onChange={(e) => setNewCard((p) => ({ ...p, definition: e.target.value }))}
            placeholder="Concise definition..."
            className="clay-input min-h-10! py-1.5! text-xs! sm:col-span-2"
          />
          <input
            type="text"
            value={newCard.author}
            onChange={(e) => setNewCard((p) => ({ ...p, author: e.target.value }))}
            placeholder="Author / Theorist"
            className="clay-input min-h-10! py-1.5! text-xs!"
          />
          <input
            type="text"
            value={newCard.work}
            onChange={(e) => setNewCard((p) => ({ ...p, work: e.target.value }))}
            placeholder="Book / Work & Year"
            className="clay-input min-h-10! py-1.5! text-xs!"
          />
          <input
            type="text"
            value={newCard.examTip}
            onChange={(e) => setNewCard((p) => ({ ...p, examTip: e.target.value }))}
            placeholder="Exam tip / How to apply in analysis"
            className="clay-input min-h-10! py-1.5! text-xs! sm:col-span-2"
          />
          <div className="flex justify-end gap-2 sm:col-span-2">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="rounded-full bg-white px-4 py-1.5 text-xs font-bold text-slate-700 cursor-pointer"
            >
              Cancel
            </button>
            <button type="submit" className="clay-pill-purple px-4 py-1.5 text-xs font-bold cursor-pointer">
              Save Flashcard
            </button>
          </div>
        </form>
      )}

      {current ? (
        <div className="mt-5 space-y-4">
          <div style={{ perspective: '1000px' }}>
            <motion.button
              type="button"
              onClick={handleFlip}
              animate={{ rotateY: flipped ? 180 : 0 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              style={{ transformStyle: 'preserve-3d' }}
              className="relative w-full min-h-56 text-start cursor-pointer"
            >
              {/* Front Face */}
              <div
                style={{ backfaceVisibility: 'hidden' }}
                className={`clay-card-lavender flex min-h-56 flex-col justify-between p-6 ${
                  flipped ? 'pointer-events-none' : ''
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-full bg-white px-3 py-1 text-xs font-extrabold text-violet-800 shadow-sm">
                    {current.paper} • {current.subject}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-violet-700">
                    <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                    Tap to reveal explanation
                  </span>
                </div>

                <div className="my-4 text-center">
                  <p className="text-xs font-bold uppercase tracking-widest text-violet-700">
                    Exam Keyword
                  </p>
                  <p className="mt-2 text-2xl font-black text-indigo-950 sm:text-3xl">
                    {current.keyword}
                  </p>
                  <p className="mt-1.5 text-sm font-medium text-slate-600">{current.cue}</p>
                </div>

                <div className="flex justify-between text-xs font-bold text-slate-500">
                  <span>
                    Card {safeIndex + 1} of {deck.length}
                  </span>
                  {masteredIds.includes(current.id) && (
                    <span className="text-emerald-700">✓ Mastered</span>
                  )}
                </div>
              </div>

              {/* Back Face */}
              <div
                style={{
                  backfaceVisibility: 'hidden',
                  transform: 'rotateY(180deg)',
                }}
                className="clay-card-butter absolute inset-0 flex min-h-56 flex-col justify-between p-6 overflow-y-auto"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-amber-900">
                    {current.keyword}
                  </span>
                  <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-bold text-amber-800">
                    {current.year}
                  </span>
                </div>

                <div className="my-2 space-y-2 text-sm text-indigo-950">
                  <p className="font-semibold leading-snug">{current.definition}</p>
                  <p className="text-xs text-slate-700">
                    <strong>Author &amp; Book:</strong> {current.author} — <em>{current.work}</em>
                  </p>
                  <p className="rounded-xl bg-white/80 p-2.5 text-xs font-medium text-indigo-950">
                    <Sparkles className="me-1 inline h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
                    <strong>Exam Tip:</strong> {current.examTip}
                  </p>
                </div>

                <span className="text-[11px] font-bold text-amber-900">Tap to flip back</span>
              </div>
            </motion.button>
          </div>

          {/* Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Previous flashcard"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-violet-100 text-violet-900 hover:bg-violet-200 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={handleNext}
                aria-label="Next flashcard"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-violet-100 text-violet-900 hover:bg-violet-200 cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setFlipped(false);
                  setIndex(Math.floor(Math.random() * deck.length));
                }}
                className="inline-flex h-10 items-center gap-1.5 rounded-full bg-violet-50 px-3.5 text-xs font-bold text-violet-800 hover:bg-violet-100 cursor-pointer"
              >
                <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
                Shuffle
              </button>
            </div>

            <button
              type="button"
              onClick={handleMastered}
              className="clay-pill-purple inline-flex h-10 items-center gap-1.5 px-4 text-xs font-bold cursor-pointer"
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>Got It! Mark Mastered</span>
            </button>
          </div>
        </div>
      ) : (
        <p className="mt-4 text-center text-sm text-slate-500">
          No flashcards match this Paper or keyword filter.
        </p>
      )}
    </section>
  );
}
