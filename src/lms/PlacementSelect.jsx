import { PAPERS, placeItem } from './syllabus';

/** Picks where an item sits: paper, unit and subtopic in one dropdown. */
export default function PlacementSelect({ item, onChange, id, filterPaper = null, className = '' }) {
  const place = placeItem(item);
  const value = `${place.unitId}|${place.subtopic}`;
  const visiblePapers = filterPaper ? PAPERS.filter((p) => p.id === filterPaper) : PAPERS;
  return (
    <select
      id={id}
      value={value}
      onChange={(e) => {
        const [unitId, subtopic] = e.target.value.split('|');
        const paper = unitId.startsWith('p1') ? 'Paper 1' : 'Paper 2';
        onChange({ paper, unitId, subtopic });
      }}
      className={`clay-input min-h-9! rounded-full! py-1! text-xs! ${className}`}
    >
      {place.unitId === 'other' && <option value="other|">Not sorted yet</option>}
      {visiblePapers.map((paper) =>
        paper.units.map((unit) => (
          <optgroup key={unit.id} label={`${paper.label} • Unit ${unit.numeral}: ${unit.name}`}>
            <option value={`${unit.id}|`}>{unit.name} (whole unit)</option>
            {unit.subtopics.map((st) => (
              <option key={st} value={`${unit.id}|${st}`}>
                {st}
              </option>
            ))}
          </optgroup>
        ))
      )}
    </select>
  );
}
