import { BookOpen } from 'lucide-react';
import { UGC_NET_PAPER2_CATEGORIES } from './ugcNetSyllabus';

export default function SyllabusCategoryBar({
  selectedCategory = '',
  selectedSubtopic = '',
  onSelectCategory,
  onSelectSubtopic,
  darkTheme = false,
}) {
  const activeCatObj = UGC_NET_PAPER2_CATEGORIES.find((c) => c.name === selectedCategory);
  const litCats = UGC_NET_PAPER2_CATEGORIES.filter((c) => c.group === 'Literature');
  const coreCats = UGC_NET_PAPER2_CATEGORIES.filter((c) => c.group === 'Core Subjects');

  return (
    <div
      className={`rounded-2xl border p-4 space-y-3 ${
        darkTheme
          ? 'border-rose-400/30 bg-[#1a0713]/85 text-white'
          : 'border-violet-200/80 bg-[#fdf9f6] text-indigo-950'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider">
          <BookOpen
            className={`h-3.5 w-3.5 ${darkTheme ? 'text-amber-300' : 'text-violet-700'}`}
            aria-hidden="true"
          />
          <span>UGC NET English Paper II • 10 Units &amp; 12 Categories</span>
        </p>
        {selectedCategory && (
          <button
            type="button"
            onClick={() => {
              onSelectCategory('');
              onSelectSubtopic?.('');
            }}
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold cursor-pointer ${
              darkTheme
                ? 'bg-rose-900/70 text-rose-100 hover:bg-rose-800'
                : 'bg-violet-100 text-violet-900 hover:bg-violet-200'
            }`}
          >
            Show All Categories
          </button>
        )}
      </div>

      {/* Literature Categories (6) */}
      <div className="space-y-1.5">
        <p
          className={`text-[10px] font-extrabold uppercase tracking-wider ${
            darkTheme ? 'text-amber-200/80' : 'text-slate-500'
          }`}
        >
          Literature Categories
        </p>
        <div className="flex flex-wrap gap-1.5">
          {litCats.map((cat) => {
            const active = selectedCategory === cat.name;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  onSelectCategory(active ? '' : cat.name);
                  onSelectSubtopic?.('');
                }}
                className={`rounded-full px-3 py-1 text-[11px] font-bold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#be123c] text-white shadow'
                    : darkTheme
                    ? 'bg-white/10 text-rose-100 hover:bg-white/20'
                    : 'border border-violet-200 bg-white text-indigo-950 hover:bg-violet-50'
                }`}
              >
                {cat.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Other Main Subject Categories (6) */}
      <div className="space-y-1.5">
        <p
          className={`text-[10px] font-extrabold uppercase tracking-wider ${
            darkTheme ? 'text-amber-200/80' : 'text-slate-500'
          }`}
        >
          Core Subject Categories (Units V–X)
        </p>
        <div className="flex flex-wrap gap-1.5">
          {coreCats.map((cat) => {
            const active = selectedCategory === cat.name;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  onSelectCategory(active ? '' : cat.name);
                  onSelectSubtopic?.('');
                }}
                className={`rounded-full px-3 py-1 text-[11px] font-bold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#be123c] text-white shadow'
                    : darkTheme
                    ? 'bg-white/10 text-rose-100 hover:bg-white/20'
                    : 'border border-violet-200 bg-white text-indigo-950 hover:bg-violet-50'
                }`}
              >
                {cat.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Subtopics for the Selected Category (e.g. Poetry, Fiction, Short Story, Non-fictional Prose) */}
      {activeCatObj && (
        <div
          className={`flex flex-wrap items-center gap-1.5 border-t pt-2.5 ${
            darkTheme ? 'border-rose-400/25' : 'border-violet-200/80'
          }`}
        >
          <span
            className={`me-1 text-[10px] font-extrabold uppercase ${
              darkTheme ? 'text-amber-300' : 'text-violet-800'
            }`}
          >
            {activeCatObj.units} Subtopics:
          </span>
          {activeCatObj.subtopics.map((sub) => {
            const subActive = selectedSubtopic === sub;
            return (
              <button
                key={sub}
                type="button"
                onClick={() => onSelectSubtopic?.(subActive ? '' : sub)}
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold cursor-pointer ${
                  subActive
                    ? 'bg-amber-400 text-[#1d0f07]'
                    : darkTheme
                    ? 'bg-rose-950/80 text-rose-100 hover:bg-rose-900'
                    : 'bg-amber-100 text-amber-950 hover:bg-amber-200'
                }`}
              >
                {sub}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
