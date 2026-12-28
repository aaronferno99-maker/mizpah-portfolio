import { useState } from 'react';
import { ChevronRight, Folder, FolderPlus, Pencil, Trash2 } from 'lucide-react';
import { childFolders, folderPath } from './customFolders';
import { splitTitle, titleText } from './itemTitle';

const TONES = [
  'from-violet-50 to-white border-violet-200',
  'from-rose-50 to-white border-rose-200',
  'from-amber-50 to-white border-amber-200',
  'from-sky-50 to-white border-sky-200',
  'from-emerald-50 to-white border-emerald-200',
];

/** The folder trail after the built-in path: › Romantic Poets › Odes */
export function FolderTrail({ folders, folderId, onOpen }) {
  const path = folderPath(folders, folderId);
  return path.map((f, i) => (
    <li key={f.id} className="flex items-center gap-1.5">
      <ChevronRight className="h-4 w-4" aria-hidden="true" />
      {i < path.length - 1 ? (
        <button type="button" onClick={() => onOpen(f.id)} className="rounded-md px-1 hover:text-violet-700 cursor-pointer">
          {titleText(f.name)}
        </button>
      ) : (
        <span className="px-1 text-indigo-950">{titleText(f.name)}</span>
      )}
    </li>
  ));
}

function FolderName({ name }) {
  const { number, topic } = splitTitle(name);
  return (
    <span className="min-w-0">
      {number && <span className="mb-1 block text-xs font-bold text-violet-700">{number}</span>}
      <span className="lms-tile-title text-indigo-950 block">{topic}</span>
    </span>
  );
}

function NameForm({ initial = '', label, submitLabel, onSubmit, onCancel }) {
  const [name, setName] = useState(initial);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (name.trim()) onSubmit(name.trim());
      }}
      className="flex flex-wrap items-center gap-2"
    >
      <label className="visually-hidden" htmlFor="folder-name-input">
        {label}
      </label>
      <input
        id="folder-name-input"
        autoFocus
        value={name}
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => e.key === 'Escape' && onCancel()}
        placeholder="e.g. Romantic Poets"
        maxLength={80}
        className="clay-input min-h-10! w-56! rounded-full! py-1.5! text-sm!"
      />
      <button
        type="submit"
        disabled={!name.trim()}
        className="clay-pill-purple inline-flex h-10 items-center px-4 text-xs font-extrabold cursor-pointer disabled:opacity-50"
      >
        {submitLabel}
      </button>
      <button type="button" onClick={onCancel} className="h-10 rounded-full px-3 text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer">
        Cancel
      </button>
    </form>
  );
}

/**
 * Folder tiles inside a topic or folder, with "New folder" for the professor.
 * countOf(folderId) gives the line under each tile, e.g. "2 folders • 5 cards".
 */
export default function FolderShelf({
  folders,
  area,
  spot,
  folderId = '',
  isInstructor,
  countOf,
  onOpen,
  onCreate,
  onRename,
  onDelete,
  title,
}) {
  const [adding, setAdding] = useState(false);
  const [renaming, setRenaming] = useState('');
  const kids = childFolders(folders, area, spot, folderId);
  const canEdit = isInstructor && onCreate;
  if (!kids.length && !canEdit) return null;

  return (
    <section aria-label={title} className="mb-5">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-extrabold uppercase tracking-wider text-violet-800">{title}</h3>
        {canEdit && !adding && (
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-white px-4 text-xs font-extrabold text-indigo-950 shadow-sm hover:bg-violet-50 cursor-pointer"
          >
            <FolderPlus className="h-4 w-4 text-violet-700" aria-hidden="true" />
            {folderId ? 'New sub-folder' : 'New folder'}
          </button>
        )}
      </div>

      {adding && (
        <div className="mb-3">
          <NameForm
            label={folderId ? 'Sub-folder name' : 'Folder name'}
            submitLabel="Create"
            onCancel={() => setAdding(false)}
            onSubmit={(name) => {
              onCreate(name, folderId);
              setAdding(false);
            }}
          />
        </div>
      )}

      {kids.length > 0 ? (
        <ul className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-3 2xl:grid-cols-4" role="list">
          {kids.map((f, idx) => (
            <li key={f.id} className="relative">
              {renaming === f.id ? (
                <div className="flex min-h-24 items-center rounded-2xl border border-violet-200 bg-white p-3">
                  <NameForm
                    initial={f.name}
                    label="New name"
                    submitLabel="Save"
                    onCancel={() => setRenaming('')}
                    onSubmit={(name) => {
                      onRename(f.id, name);
                      setRenaming('');
                    }}
                  />
                </div>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => onOpen(f.id)}
                    className={`flex h-full min-h-24 w-full flex-col justify-between gap-2 rounded-2xl border bg-linear-to-br p-3.5 text-start transition-shadow hover:shadow-md cursor-pointer sm:p-5 ${TONES[idx % TONES.length]}`}
                  >
                    {/* On phones the name goes under the icon, clear of the rename and delete buttons */}
                    <span className={`flex flex-col items-start gap-2.5 sm:flex-row sm:gap-2 ${canEdit ? 'sm:pe-14' : ''}`}>
                      <Folder className="h-4 w-4 shrink-0 text-violet-700 sm:mt-0.5" aria-hidden="true" />
                      <FolderName name={f.name} />
                    </span>
                    <span className="text-xs font-semibold text-slate-500">{countOf(f.id)}</span>
                  </button>
                  {canEdit && (
                    <div className="absolute end-2 top-2 flex gap-1">
                      <button
                        type="button"
                        onClick={() => setRenaming(f.id)}
                        aria-label={`Rename ${f.name}`}
                        className="flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-slate-600 shadow-xs hover:bg-violet-50 cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`Delete the folder "${f.name}"? Anything inside moves up one level; nothing is deleted.`)) {
                            onDelete(f.id);
                          }
                        }}
                        aria-label={`Delete ${f.name}`}
                        className="flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-rose-600 shadow-xs hover:bg-rose-50 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  )}
                </>
              )}
            </li>
          ))}
        </ul>
      ) : (
        !adding && (
          <p className="rounded-2xl border border-dashed border-violet-200 bg-white/70 px-4 py-3 text-xs font-semibold text-slate-600">
            No folders here yet. Use “{folderId ? 'New sub-folder' : 'New folder'}” to group things, for example by poet or period.
          </p>
        )
      )}
    </section>
  );
}
