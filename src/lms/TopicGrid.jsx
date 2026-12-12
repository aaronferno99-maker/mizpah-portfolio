import { ClipboardCheck, Layers } from 'lucide-react';

/** Groups quizzes or flashcards by topic. */
export function groupByTopic(items) {
  const topics = new Map();
  items.forEach(({ subject, paper }) => {
    const name = subject || 'General';
    const topic = topics.get(name) || { name, paper, count: 0 };
    topic.count += 1;
    topics.set(name, topic);
  });
  return [...topics.values()].sort((a, b) => a.name.localeCompare(b.name));
}

/** One rectangle for each topic, plus one for everything. */
export default function TopicGrid({ kind, topics, total, selected, onSelect, onRevise }) {
  const isCards = kind === 'card';
  const Icon = isCards ? Layers : ClipboardCheck;
  const noun = isCards ? 'card' : 'quiz';
  const countLabel = (n) => `${n} ${n === 1 ? noun : isCards ? 'cards' : 'quizzes'}`;
  const tiles = [{ name: '', label: 'All topics', count: total }, ...topics];

  return (
    <ul className="grid grid-cols-2 gap-3 lg:grid-cols-3" role="list">
      {tiles.map((topic) => {
        const active = selected === topic.name;
        const tone = isCards
          ? active
            ? 'border-[#7b8aff] bg-[#4255ff] text-white'
            : 'border-[#3a4583] bg-[#2e3856] text-white hover:border-[#7b8aff]'
          : active
          ? 'border-violet-700 bg-violet-700 text-white'
          : 'border-violet-200 bg-white text-indigo-950 hover:border-violet-500';
        return (
          <li
            key={topic.name || 'all'}
            className={`flex min-h-28 flex-col rounded-2xl border-2 transition-colors ${tone}`}
          >
            <button
              type="button"
              aria-pressed={active}
              onClick={() => onSelect(topic.name)}
              className="flex flex-1 flex-col justify-between gap-3 rounded-2xl p-4 text-start cursor-pointer"
            >
              <span className="text-sm font-extrabold leading-snug">{topic.label || topic.name}</span>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {[topic.paper, countLabel(topic.count)].filter(Boolean).join(', ')}
              </span>
            </button>
            {onRevise && topic.name && (
              <button
                type="button"
                onClick={() => onRevise(topic.name)}
                aria-label={`Revision cards for ${topic.name}`}
                className={`mx-4 mb-4 inline-flex min-h-9 items-center justify-center gap-1.5 rounded-full text-xs font-bold cursor-pointer ${
                  active ? 'bg-white text-violet-800' : 'bg-violet-100 text-violet-900 hover:bg-violet-200'
                }`}
              >
                <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                Revision
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
