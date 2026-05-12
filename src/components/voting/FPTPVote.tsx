import { useState } from 'react';
import type { Rule } from '../../types';

interface Props {
  rules: Rule[];
  onSubmit: (data: string) => void;
  submitting: boolean;
}

export default function FPTPVote({ rules, onSubmit, submitting }: Props) {
  const [selected, setSelected] = useState<string | null>(null);

  return (
    <div>
      <p className="text-sm text-stone-500 mb-3">Pick your one favorite rule.</p>
      <ul className="space-y-2 mb-4">
        {rules.map((rule) => (
          <li key={rule.id}>
            <label
              className={`flex items-start gap-3 p-3 border rounded-lg cursor-pointer transition-colors ${
                selected === rule.id
                  ? 'border-red-500 bg-red-50'
                  : 'border-stone-200 hover:border-stone-300 bg-stone-50'
              }`}
            >
              <input
                type="radio"
                name="fptp"
                value={rule.id}
                checked={selected === rule.id}
                onChange={() => setSelected(rule.id)}
                className="mt-1 accent-red-700"
              />
              <div className="min-w-0">
                <p className="font-medium text-stone-700">{rule.title}</p>
                <p className="text-xs text-stone-400">{rule.description}</p>
              </div>
            </label>
          </li>
        ))}
      </ul>
      <button
        onClick={() => selected && onSubmit(selected)}
        disabled={!selected || submitting}
        className="w-full py-3 bg-red-700 text-white rounded-lg font-medium hover:bg-red-800 disabled:opacity-50 transition-colors"
      >
        {submitting ? 'Submitting...' : 'Submit Vote'}
      </button>
    </div>
  );
}
