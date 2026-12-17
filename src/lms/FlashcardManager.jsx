import { useState } from 'react';
import { Download, Eye, EyeOff, FileSpreadsheet, Plus, Send, Sparkles, Trash2 } from 'lucide-react';
import { cardPoints } from './FlashcardDeck';
import QuizTimeCard from './QuizTimeCard';
import {
  downloadFlashcardSheetsTemplate,
  downloadFlashcardWordTemplate,
  parseFlashcardsFromFile,
} from './flashcardImportParser';
import { isPublished, placementFields } from './syllabus';
import FolderSelect from './FolderSelect';
import { CORE_TOPICS, LIT_TOPICS, PAPER1_TOPICS, foldersOf, quizFields, quizPlace } from './quizTopics';

/** A text box that saves when you leave it, so typing stays smooth. */
function SavedField({ id, label, value, multiline, placeholder, onSave }) {
  const Tag = multiline ? 'textarea' : 'input';
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-[11px] font-bold text-slate-500">
        {label}
      </label>
      <Tag
        id={id}
        key={value}
        defaultValue={value}
        placeholder={placeholder}
        rows={multiline ? 3 : undefined}
        onBlur={(e) => {
          if (e.target.value !== value) onSave(e.target.value);
        }}
        className="clay-input text-sm!"
      />
    </div>
  );
}

const LETTERS = ['A', 'B', 'C', 'D'];

/** Editor for a question card: Question, Option A-D, Correct, Explanation, Keywords and Notes. */
function QuestionCardFields({ card, onUpdate }) {
  const options = [0, 1, 2, 3].map((i) => card.options?.[i] || '');
  const correctIndex = Number.isInteger(card.correctIndex) ? card.correctIndex : 0;
  const saveOptions = (next, nextCorrect = correctIndex) =>
    onUpdate(card.id, { options: next, correctIndex: nextCorrect, keyword: next[nextCorrect] || '' });
  return (
    <div className="mt-3 grid gap-3">
      <SavedField
        id={`fc-q-${card.id}`}
        label="Question (who, what, when, where…)"
        value={card.question || ''}
        multiline
        placeholder="e.g. Who wrote Things Fall Apart (1958)?"
        onSave={(question) => onUpdate(card.id, { question })}
      />
      <div className="grid gap-3 sm:grid-cols-2">
        {options.map((opt, i) => (
          <SavedField
            key={i}
            id={`fc-o${i}-${card.id}`}
            label={`Option ${LETTERS[i]}`}
            value={opt}
            onSave={(val) => saveOptions(options.map((o, j) => (j === i ? val : o)))}
          />
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-[8rem_1fr_1fr]">
        <div>
          <label htmlFor={`fc-c-${card.id}`} className="mb-1 block text-[11px] font-bold text-slate-500">
            Correct
          </label>
          <select
            id={`fc-c-${card.id}`}
            value={correctIndex}
            onChange={(e) => saveOptions(options, Number(e.target.value))}
            className="clay-input text-sm!"
          >
            {LETTERS.map((l, i) => (
              <option key={l} value={i}>
                {l}
              </option>
            ))}
          </select>
        </div>
        <SavedField
          id={`fc-exp-${card.id}`}
          label="Explanation"
          value={card.definition || ''}
          multiline
          onSave={(definition) => onUpdate(card.id, { definition })}
        />
        <SavedField
          id={`fc-kn-${card.id}`}
          label="Keywords and Notes (one per line)"
          value={(card.points || []).join('\n')}
          multiline
          onSave={(text) => onUpdate(card.id, { points: text.split('\n').map((p) => p.trim()).filter(Boolean) })}
        />
      </div>
    </div>
  );
}

/** Professor tools under the deck: write cards, move them between topics, publish them. */
export default function FlashcardManager({
  cards,
  placement,
  canAdd = true,
  onAdd,
  onImport,
  onUpdate,
  onDelete,
  onPublish,
  folderArea = '',
  folders = [],
  onMoveToFolder,
}) {
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [previewCardId, setPreviewCardId] = useState(null);
  const drafts = cards.filter((c) => !isPublished(c));
  // Keep the literature topic, genre and folder too, so a card made inside
  // Paper 2 › British Literature › Poetry › Romantic Poets stays there.
  const target = {
    ...(placement?.quizTopic
      ? quizFields({ topic: placement.quizTopic, folder: placement.quizFolder || '' })
      : placementFields(placement)),
    folderId: placement?.folderId || '',
  };
  const subjectList =
    placement?.paper === 'Paper 1' ? PAPER1_TOPICS : [...LIT_TOPICS, ...CORE_TOPICS];

  const handleAdd = () => {
    onAdd({
      id: `fc-${Date.now()}`,
      ...target,
      question: '',
      options: ['', '', '', ''],
      correctIndex: 0,
      keyword: '',
      definition: '',
      points: [],
      published: false,
    });
    setNotice('A blank draft card was added at the top of the list.');
  };

  const handleImport = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setBusy(true);
    setNotice('');
    try {
      const parsed = await parseFlashcardsFromFile(file, { paper: placement.paper });
      const placed = parsed.map((c) => ({ ...c, ...target, published: false }));
      onImport(placed, file.name);
      setNotice(`Imported ${placed.length} card${placed.length === 1 ? '' : 's'} as drafts. Publish them when ready.`);
    } catch (err) {
      setNotice(err?.message || 'That file could not be read.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section aria-labelledby="fc-manage-heading" className="mt-8 border-t border-violet-100 pt-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 id="fc-manage-heading" className="text-base font-extrabold text-indigo-950">
            Manage flashcards here ({cards.length})
          </h3>
          <p className="text-xs text-slate-500">
            New cards start as drafts. Students only see a card once you publish it.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {canAdd ? (
            <>
          <button
            type="button"
            onClick={downloadFlashcardSheetsTemplate}
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-white px-3.5 text-xs font-extrabold text-emerald-800 shadow-sm hover:bg-emerald-50 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Excel Template
          </button>
          <button
            type="button"
            onClick={downloadFlashcardWordTemplate}
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-white px-3.5 text-xs font-extrabold text-sky-800 shadow-sm hover:bg-sky-50 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Word Template
          </button>
          <label className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full bg-white px-4 text-xs font-extrabold text-indigo-950 shadow-sm hover:bg-violet-50">
            <FileSpreadsheet className="h-4 w-4 text-emerald-700" aria-hidden="true" />
            {busy ? 'Importing…' : 'Import Sheets / Docs'}
            <input type="file" accept=".xlsx,.xls,.csv,.docx,.doc,.txt" onChange={handleImport} className="visually-hidden" />
          </label>
          <button
            type="button"
            onClick={handleAdd}
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-white px-4 text-xs font-extrabold text-indigo-950 shadow-sm hover:bg-violet-50 cursor-pointer"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add card
          </button>
            </>
          ) : (
            <span className="text-xs font-bold text-slate-500">Open a unit to add new cards to it.</span>
          )}
          <button
            type="button"
            disabled={!drafts.length}
            onClick={() => onPublish(drafts.map((c) => c.id))}
            className="clay-pill-purple inline-flex h-10 items-center gap-1.5 px-4 text-xs font-extrabold cursor-pointer disabled:cursor-default disabled:opacity-50"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            Publish {drafts.length ? `${drafts.length} draft${drafts.length === 1 ? '' : 's'}` : 'drafts'}
          </button>
        </div>
      </div>

      {notice && (
        <p role="status" className="mt-3 rounded-xl bg-violet-50 px-3 py-2 text-xs font-bold text-violet-900">
          {notice}
        </p>
      )}

      <ol className="mt-4 space-y-3" role="list">
        {cards.map((card, idx) => {
          const published = isPublished(card);
          return (
            <li key={card.id} className="rounded-2xl border border-violet-100 bg-white p-4 shadow-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-black text-violet-700">{idx + 1}</span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                    published ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-900'
                  }`}
                >
                  {published ? 'Published' : 'Draft'}
                </span>
                <div className="grid min-w-64 flex-1 grid-cols-2 gap-2">
                  <div>
                    <label htmlFor={`fc-subj-${card.id}`} className="mb-0.5 block text-[10px] font-bold text-slate-500">
                      Subject
                    </label>
                    <select
                      id={`fc-subj-${card.id}`}
                      value={quizPlace(card).topic}
                      onChange={(e) => {
                        const nextT = e.target.value;
                        const nextF = foldersOf(nextT)[0]?.id || '';
                        onUpdate(card.id, { ...quizFields({ topic: nextT, folder: nextF }), folderId: '' });
                      }}
                      className="clay-input min-h-9! w-full! rounded-full! py-1! text-xs!"
                    >
                      {!subjectList.some((s) => s.id === quizPlace(card).topic) && (
                        <option value={quizPlace(card).topic}>Select Subject</option>
                      )}
                      {subjectList.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor={`fc-sub-${card.id}`} className="mb-0.5 block text-[10px] font-bold text-slate-500">
                      Sub-subject
                    </label>
                    <select
                      id={`fc-sub-${card.id}`}
                      value={quizPlace(card).folder}
                      onChange={(e) =>
                        onUpdate(card.id, { ...quizFields({ topic: quizPlace(card).topic, folder: e.target.value }), folderId: '' })
                      }
                      className="clay-input min-h-9! w-full! rounded-full! py-1! text-xs!"
                    >
                      {foldersOf(quizPlace(card).topic).map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                {folderArea && onMoveToFolder && (
                  <FolderSelect
                    id={`fc-folder-${card.id}`}
                    item={card}
                    area={folderArea}
                    folders={folders}
                    onChange={(fid) => onMoveToFolder(card.id, fid)}
                  />
                )}
                <button
                  type="button"
                  onClick={() => setPreviewCardId((cur) => (cur === card.id ? null : card.id))}
                  className={`inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-bold cursor-pointer ${
                    previewCardId === card.id
                      ? 'bg-amber-100 text-amber-950'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  {previewCardId === card.id ? 'Hide Preview' : 'Preview'}
                </button>
                <button
                  type="button"
                  onClick={() => (published ? onUpdate(card.id, { published: false }) : onPublish([card.id]))}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-violet-50 px-3 text-xs font-bold text-violet-900 hover:bg-violet-100 cursor-pointer"
                >
                  {published ? <EyeOff className="h-3.5 w-3.5" aria-hidden="true" /> : <Eye className="h-3.5 w-3.5" aria-hidden="true" />}
                  {published ? 'Unpublish' : 'Publish'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm('Delete this flashcard?')) onDelete(card.id);
                  }}
                  aria-label={`Delete ${card.keyword || card.question || 'card'}`}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full border border-rose-200 bg-white px-3 text-xs font-bold text-rose-700 shadow-sm hover:bg-rose-50 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Delete
                </button>
              </div>

              {'question' in card ? <QuestionCardFields card={card} onUpdate={onUpdate} /> : (
              <div className="mt-3 grid gap-3 md:grid-cols-[1fr_1.4fr_1.4fr]">
                <SavedField
                  id={`fc-term-${card.id}`}
                  label="Title (front of card)"
                  value={card.keyword || ''}
                  placeholder="e.g. Linear Structure"
                  onSave={(keyword) => onUpdate(card.id, { keyword })}
                />
                <SavedField
                  id={`fc-def-${card.id}`}
                  label="Meaning (back of card)"
                  value={card.definition || ''}
                  multiline
                  placeholder="One or two sentences"
                  onSave={(definition) => onUpdate(card.id, { definition })}
                />
                <SavedField
                  id={`fc-pts-${card.id}`}
                  label="Points to be Remembered (one per line)"
                  value={cardPoints(card).join('\n')}
                  multiline
                  placeholder={'Provides a sense of stability\nShows cause and effect'}
                  onSave={(text) =>
                    onUpdate(card.id, { points: text.split('\n').map((p) => p.trim()).filter(Boolean) })
                  }
                />
              </div>
              )}
              {previewCardId === card.id && (
                <div className="mt-4 flex justify-center rounded-2xl bg-violet-50/60 p-4">
                  <div className="qt-wrap">
                    <QuizTimeCard
                      card={card}
                      choices={card.question ? (card.options || []).filter(Boolean) : []}
                      picked=""
                      onPick={() => {}}
                      points={cardPoints(card)}
                      footer={`${card.paper || placement?.paper || 'Paper 2'} Preview`}
                    />
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ol>

      {canAdd && (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={handleAdd}
            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-violet-200 bg-white px-5 text-xs font-extrabold text-indigo-950 shadow-sm hover:bg-violet-50 cursor-pointer"
          >
            <Plus className="h-4 w-4 text-violet-700" aria-hidden="true" />
            <span>Add Next Flashcard</span>
          </button>
          <button
            type="button"
            disabled={!drafts.length}
            onClick={() => onPublish(drafts.map((c) => c.id))}
            className="clay-pill-purple inline-flex h-10 items-center gap-1.5 px-5 text-xs font-extrabold cursor-pointer disabled:cursor-default disabled:opacity-50"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            Publish {drafts.length ? `${drafts.length} draft${drafts.length === 1 ? '' : 's'}` : 'drafts'}
          </button>
        </div>
      )}
    </section>
  );
}
