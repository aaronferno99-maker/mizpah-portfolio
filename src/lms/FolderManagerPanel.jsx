import { useState } from 'react';
import { ArrowRight, Folder, FolderPlus, FolderTree, Pencil, Trash2 } from 'lucide-react';
import { FOLDER_AREAS, childFolders, spotKey, spotLabel } from './customFolders';
import { splitTitle } from './itemTitle';
import { CORE_TOPICS, LIT_TOPICS, PAPER1_TOPICS, foldersOf } from './quizTopics';

function InlineName({ initial = '', placeholder, submitLabel, onSubmit, onCancel }) {
  const [name, setName] = useState(initial);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!name.trim()) return;
        onSubmit(name.trim());
        if (!onCancel) setName('');
      }}
      className="flex flex-wrap items-center gap-2"
    >
      <input
        aria-label={placeholder}
        autoFocus={Boolean(onCancel)}
        value={name}
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => e.key === 'Escape' && onCancel?.()}
        placeholder={placeholder}
        maxLength={80}
        className="clay-input min-h-10! w-60! rounded-full! py-1.5! text-sm!"
      />
      <button
        type="submit"
        disabled={!name.trim()}
        className="clay-pill-purple inline-flex h-10 items-center px-4 text-xs font-extrabold cursor-pointer disabled:opacity-50"
      >
        {submitLabel}
      </button>
      {onCancel && (
        <button type="button" onClick={onCancel} className="h-10 rounded-full px-3 text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer">
          Cancel
        </button>
      )}
    </form>
  );
}

function FolderRow({ folder, folders, area, spot, depth, editing, setEditing, onCreate, onRename, onDelete, onOpen }) {
  const kids = childFolders(folders, area, spot, folder.id);
  const { number, topic } = splitTitle(folder.name);
  const isRenaming = editing === `rename-${folder.id}`;
  const isAdding = editing === `add-${folder.id}`;
  return (
    <li>
      <div
        className="flex flex-wrap items-center gap-1 rounded-xl border border-violet-100 bg-white px-3 py-2 sm:gap-2"
        style={{ marginInlineStart: depth * 20 }}
      >
        {isRenaming ? (
          <InlineName
            initial={folder.name}
            placeholder="Folder name"
            submitLabel="Save"
            onCancel={() => setEditing('')}
            onSubmit={(name) => {
              onRename(folder.id, name);
              setEditing('');
            }}
          />
        ) : (
          <>
            <span className="flex min-w-0 basis-full items-start gap-2.5 py-1 sm:flex-1 sm:basis-0 sm:items-center">
              <Folder className="mt-1 h-4 w-4 shrink-0 text-violet-700 sm:mt-0" aria-hidden="true" />
              <span className="flex min-w-0 flex-col gap-x-3 gap-y-0.5 sm:flex-row sm:items-baseline">
                {number && <span className="shrink-0 text-xs font-bold text-violet-700 tabular-nums sm:w-24">{number}</span>}
                <span className="lms-item-title min-w-0">{topic}</span>
              </span>
            </span>
            <button
              type="button"
              onClick={() => setEditing(`add-${folder.id}`)}
              className="inline-flex h-8 items-center gap-1 rounded-full bg-violet-50 px-2.5 text-[11px] font-extrabold text-violet-900 hover:bg-violet-100 cursor-pointer"
            >
              <FolderPlus className="h-3.5 w-3.5" aria-hidden="true" />
              Sub-folder
            </button>
            <button
              type="button"
              onClick={() => onOpen(folder.id)}
              className="inline-flex h-8 items-center gap-1 rounded-full bg-indigo-950 px-2.5 text-[11px] font-extrabold text-white hover:bg-violet-800 cursor-pointer"
            >
              Open
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setEditing(`rename-${folder.id}`)}
              aria-label={`Rename ${folder.name}`}
              className="flex h-8 w-8 items-center justify-center rounded-full text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => {
                if (window.confirm(`Delete the folder "${folder.name}"? Anything inside moves up one level; nothing is deleted.`)) {
                  onDelete(folder.id);
                }
              }}
              aria-label={`Delete ${folder.name}`}
              className="flex h-8 w-8 items-center justify-center rounded-full text-rose-600 hover:bg-rose-50 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </>
        )}
      </div>
      {isAdding && (
        <div className="mt-2" style={{ marginInlineStart: (depth + 1) * 20 }}>
          <InlineName
            placeholder={`Sub-folder in ${folder.name}`}
            submitLabel="Create"
            onCancel={() => setEditing('')}
            onSubmit={(name) => {
              onCreate(name, folder.id);
              setEditing('');
            }}
          />
        </div>
      )}
      {kids.length > 0 && (
        <ul className="mt-2 space-y-2" role="list">
          {kids.map((k) => (
            <FolderRow
              key={k.id}
              folder={k}
              folders={folders}
              area={area}
              spot={spot}
              depth={depth + 1}
              editing={editing}
              setEditing={setEditing}
              onCreate={onCreate}
              onRename={onRename}
              onDelete={onDelete}
              onOpen={onOpen}
            />
          ))}
        </ul>
      )}
    </li>
  );
}

/**
 * Overview: make folders and sub-folders for Paper 1, Paper 2, Quizzes and Flashcards.
 * Pick the page, the topic and its subtopic (e.g. British Literature › Poetry), then add folders there.
 */
export default function FolderManagerPanel({ folders, onCreate, onRename, onDelete, onOpen }) {
  const [area, setArea] = useState('flashcards');
  const [paperChoice, setPaperChoice] = useState('Paper 2');
  const areaInfo = FOLDER_AREAS.find((a) => a.id === area);
  const paper = areaInfo.paper || paperChoice;
  const topics = paper === 'Paper 1' ? PAPER1_TOPICS : [...LIT_TOPICS, ...CORE_TOPICS];
  const [topicByPaper, setTopicByPaper] = useState({ 'Paper 1': PAPER1_TOPICS[0].id, 'Paper 2': LIT_TOPICS[0].id });
  const topic = topicByPaper[paper];
  const subs = foldersOf(topic);
  const [subByTopic, setSubByTopic] = useState({});
  const sub = subs.some((s) => s.id === subByTopic[topic]) ? subByTopic[topic] : subs[0]?.id || '';
  const [editing, setEditing] = useState('');

  const spot = spotKey(paper, topic, sub);
  const top = childFolders(folders, area, spot, '');
  const areaTotal = (id) => (folders || []).filter((f) => f.area === id).length;
  const create = (name, parentId = '') => onCreate({ name, area, spot, parentId });
  const open = (fid) => onOpen({ area, paper, topic, sub, fid });

  return (
    <section aria-labelledby="folders-heading" className="clay-card space-y-4 p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <FolderTree className="h-5 w-5 text-violet-700" aria-hidden="true" />
          <div>
            <h3 id="folders-heading" className="text-base font-extrabold text-indigo-950">
              Folders &amp; sub-folders
            </h3>
            <p className="text-xs text-slate-600">
              Group quizzes, flipbooks, videos and flashcards inside a subtopic, for example Poetry › Romantic Poets › Odes.
            </p>
          </div>
        </div>
      </div>

      <div role="tablist" aria-label="Where the folder goes" className="flex flex-wrap gap-2">
        {FOLDER_AREAS.map((a) => {
          const active = a.id === area;
          const n = areaTotal(a.id);
          return (
            <button
              key={a.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setArea(a.id);
                setEditing('');
              }}
              className={`inline-flex min-h-10 items-center gap-1.5 rounded-full px-4 text-xs font-extrabold cursor-pointer ${
                active ? 'bg-indigo-950 text-white' : 'border border-violet-200 bg-white text-indigo-950 hover:bg-violet-50'
              }`}
            >
              {a.label}
              <span className={`rounded-full px-1.5 text-[10px] ${active ? 'bg-white/20' : 'bg-violet-100 text-violet-800'}`}>{n}</span>
            </button>
          );
        })}
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {!areaInfo.paper && (
          <div>
            <label htmlFor="folder-paper" className="mb-1 block text-[11px] font-bold text-slate-500">
              Paper
            </label>
            <select
              id="folder-paper"
              value={paperChoice}
              onChange={(e) => setPaperChoice(e.target.value)}
              className="clay-input min-h-10! w-full! rounded-full! py-1.5! text-sm!"
            >
              <option>Paper 1</option>
              <option>Paper 2</option>
            </select>
          </div>
        )}
        <div>
          <label htmlFor="folder-topic" className="mb-1 block text-[11px] font-bold text-slate-500">
            {paper === 'Paper 1' ? 'Unit' : 'Subject'}
          </label>
          <select
            id="folder-topic"
            value={topic}
            onChange={(e) => setTopicByPaper((prev) => ({ ...prev, [paper]: e.target.value }))}
            className="clay-input min-h-10! w-full! rounded-full! py-1.5! text-sm!"
          >
            {topics.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="folder-sub" className="mb-1 block text-[11px] font-bold text-slate-500">
            {paper === 'Paper 1' || topic.startsWith('p2-') ? 'Subtopic' : 'Genre'}
          </label>
          <select
            id="folder-sub"
            value={sub}
            onChange={(e) => setSubByTopic((prev) => ({ ...prev, [topic]: e.target.value }))}
            className="clay-input min-h-10! w-full! rounded-full! py-1.5! text-sm!"
          >
            {subs.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="rounded-2xl bg-violet-50/60 p-3.5 sm:p-4">
        <p className="mb-3 text-xs font-bold text-violet-900">
          {areaInfo.label} › {spotLabel(spot)}
        </p>
        {top.length > 0 ? (
          <ul className="space-y-2" role="list">
            {top.map((f) => (
              <FolderRow
                key={f.id}
                folder={f}
                folders={folders}
                area={area}
                spot={spot}
                depth={0}
                editing={editing}
                setEditing={setEditing}
                onCreate={create}
                onRename={onRename}
                onDelete={onDelete}
                onOpen={open}
              />
            ))}
          </ul>
        ) : (
          <p className="text-xs font-semibold text-slate-600">No folders here yet.</p>
        )}
        <div className="mt-3">
          <InlineName key={`${area}-${spot}`} placeholder="New folder name, e.g. Romantic Poets" submitLabel="Create folder" onSubmit={(name) => create(name)} />
        </div>
      </div>
    </section>
  );
}
