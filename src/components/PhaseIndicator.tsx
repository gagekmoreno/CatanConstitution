import type { Phase } from '../types';

const PHASES: { key: Phase; label: string }[] = [
  { key: 'lobby', label: 'Lobby' },
  { key: 'submit', label: 'Submit' },
  { key: 'vote', label: 'Vote' },
  { key: 'veto', label: 'Veto' },
  { key: 'results', label: 'Results' },
];

export default function PhaseIndicator({ currentPhase }: { currentPhase: Phase }) {
  const currentIndex = PHASES.findIndex((p) => p.key === currentPhase);

  return (
    <div className="flex items-center justify-between mb-8">
      {PHASES.map((phase, i) => (
        <div key={phase.key} className="flex items-center flex-1">
          <div className="flex flex-col items-center flex-1">
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                i <= currentIndex
                  ? 'bg-red-700 text-white'
                  : 'bg-stone-200 text-stone-400'
              }`}
            >
              {i + 1}
            </div>
            <span
              className={`text-xs mt-1 ${
                i <= currentIndex ? 'text-red-700 font-medium' : 'text-stone-400'
              }`}
            >
              {phase.label}
            </span>
          </div>
          {i < PHASES.length - 1 && (
            <div
              className={`h-0.5 flex-1 -mt-4 ${
                i < currentIndex ? 'bg-red-700' : 'bg-stone-200'
              }`}
            />
          )}
        </div>
      ))}
    </div>
  );
}
