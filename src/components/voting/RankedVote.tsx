import { useState } from 'react';
import type { Rule } from '../../types';

interface Props {
  rules: Rule[];
  onSubmit: (data: string[]) => void;
  submitting: boolean;
}

export default function RankedVote({ rules, onSubmit, submitting }: Props) {
  const [ranked, setRanked] = useState<Rule[]>(rules);

  const moveUp = (index: number) => {
    if (index === 0) return;
    const next = [...ranked];
    [next[index - 1], next[index]] = [next[index], next[index - 1]];
    setRanked(next);
  };

  const moveDown = (index: number) => {
    if (index === ranked.length - 1) return;
    const next = [...ranked];
    [next[index], next[index + 1]] = [next[index + 1], next[index]];
    setRanked(next);
  };

  return (
    <div>
      <p className="text-sm text-stone-500 mb-3">
        Use arrows to rank rules. #1 is your top choice.
      </p>
      <ul className="space-y-2 mb-4">
        {ranked.map((rule, i) => (
          <li
            key={rule.id}
            className="flex items-center gap-3 p-3 bg-stone-50 border border-stone-200 rounded-lg"
          >
            <span className="text-lg font-bold text-red-700 w-8 text-center">{i + 1}</span>
            <div className="flex-1 min-w-0">
              <p className="font-medium text-stone-700 truncate">{rule.title}</p>
              <p className="text-xs text-stone-400 truncate">{rule.description}</p>
            </div>
            <div className="flex flex-col gap-1">
              <button
                type="button"
                onClick={() => moveUp(i)}
                disabled={i === 0}
                className="px-2 py-0.5 text-xs bg-white border border-stone-300 rounded hover:bg-stone-100 disabled:opacity-30"
              >
                ▲
              </button>
              <button
                type="button"
                onClick={() => moveDown(i)}
                disabled={i === ranked.length - 1}
                className="px-2 py-0.5 text-xs bg-white border border-stone-300 rounded hover:bg-stone-100 disabled:opacity-30"
              >
                ▼
              </button>
            </div>
          </li>
        ))}
      </ul>
      <button
        onClick={() => onSubmit(ranked.map((r) => r.id))}
        disabled={submitting}
        className="w-full py-3 bg-red-700 text-white rounded-lg font-medium hover:bg-red-800 disabled:opacity-50 transition-colors"
      >
        {submitting ? 'Submitting...' : 'Submit Ranking'}
      </button>
    </div>
  );
}
