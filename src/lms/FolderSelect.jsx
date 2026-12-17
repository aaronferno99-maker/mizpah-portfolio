import { folderChoices, itemFolderId, itemSpot } from './customFolders';

/** "Folder" dropdown on a card: move it into one of the folders made in its topic. */
export default function FolderSelect({ id, item, area, folders, onChange }) {
  const choices = folderChoices(folders, area, itemSpot(item, area));
  if (!choices.length) return null;
  return (
    <div className="min-w-40">
      <label htmlFor={id} className="mb-0.5 block text-[10px] font-bold text-slate-500">
        Folder
      </label>
      <select
        id={id}
        value={itemFolderId(item, folders, area)}
        onChange={(e) => onChange(e.target.value)}
        className="clay-input min-h-9! w-full! rounded-full! py-1! text-xs!"
      >
        <option value="">Not in a folder</option>
        {choices.map((c) => (
          <option key={c.id} value={c.id}>
            {c.label}
          </option>
        ))}
      </select>
    </div>
  );
}
