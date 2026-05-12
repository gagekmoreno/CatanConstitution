import { useState } from 'react';
import type { Rule } from '../../types';

interface Props {
  rules: Rule[];
  onSubmit: (data: Record<string, number>) => void;
  submitting: boolean;
}

export default function ScoreVote({ rules, onSubmit, submitting }: Props) {
  const [scores, setScores] = useState<Record<string, number>>(
    Object.fromEntries(rules.map((r) => [r.id, 3]))
  );

  const setScore = (id: string, score: number) => {
    setScores((prev) => ({ ...prev, [id]: score }));
  };

  const allScored = Object.keys(scores).length === rules.length;

  return (
    <div>
      <p className="text-sm text-stone-500 mb-3">Rate each rule from 1 (worst) to 5 (best).</p>
      <ul className="space-y-3 mb-4">
        {rules.map((rule) => (
          <li key={rule.id} className="p-3 bg-stone-50 border border-stone-200 rounded-lg">
            <p className="font-medium text-stone-700 mb-1">{rule.title}</p>
            <p className="text-xs text-stone-400 mb-2">{rule.description}</p>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setScore(rule.id, n)}
                  className={`w-9 h-9 rounded-lg text-sm font-bold transition-colors ${
                    scores[rule.id] === n
                      ? 'bg-red-600 text-white'
                      : 'bg-white border border-stone-300 text-stone-500 hover:border-red-400'
                  }`}
                >
                  {n}
                </button>
              ))}
              <span className="text-xs text-stone-400 ml-2">
                {scores[rule.id] === 1 && 'Poor'}
                {scores[rule.id] === 2 && 'Below Avg'}
                {scores[rule.id] === 3 && 'Average'}
                {scores[rule.id] === 4 && 'Good'}
                {scores[rule.id] === 5 && 'Excellent'}
              </span>
            </div>
          </li>
        ))}
      </ul>
      <button
        onClick={() => onSubmit(scores)}
        disabled={!allScored || submitting}
        className="w-full py-3 bg-red-700 text-white rounded-lg font-medium hover:bg-red-800 disabled:opacity-50 transition-colors"
      >
        {submitting ? 'Submitting...' : 'Submit Scores'}
      </button>
    </div>
  );
}
