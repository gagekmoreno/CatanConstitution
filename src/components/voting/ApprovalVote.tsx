import { useState } from 'react';
import type { Rule } from '../../types';

interface Props {
  rules: Rule[];
  onSubmit: (data: string[]) => void;
  submitting: boolean;
}

export default function ApprovalVote({ rules, onSubmit, submitting }: Props) {
  const [approved, setApproved] = useState<Set<string>>(new Set());

  const toggle = (id: string) => {
    const next = new Set(approved);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setApproved(next);
  };

  return (
    <div>
      <p className="text-sm text-stone-500 mb-3">
        Check every rule you approve of. Uncheck the rest.
      </p>
      <ul className="space-y-2 mb-4">
        {rules.map((rule) => (
          <li key={rule.id}>
            <label
              className={`flex items-start gap-3 p-3 border rounded-lg cursor-pointer transition-colors ${
                approved.has(rule.id)
                  ? 'border-green-500 bg-green-50'
                  : 'border-stone-200 hover:border-stone-300 bg-stone-50'
              }`}
            >
              <input
                type="checkbox"
                checked={approved.has(rule.id)}
                onChange={() => toggle(rule.id)}
                className="mt-1 accent-green-600"
              />
              <div className="min-w-0">
                <p className="font-medium text-stone-700">{rule.title}</p>
                <p className="text-xs text-stone-400">{rule.description}</p>
              </div>
            </label>
          </li>
        ))}
      </ul>
      <p className="text-sm text-stone-400 mb-2 text-center">
        {approved.size} of {rules.length} approved
      </p>
      <button
        onClick={() => onSubmit([...approved])}
        disabled={approved.size === 0 || submitting}
        className="w-full py-3 bg-red-700 text-white rounded-lg font-medium hover:bg-red-800 disabled:opacity-50 transition-colors"
      >
        {submitting ? 'Submitting...' : 'Submit Approvals'}
      </button>
    </div>
  );
}
