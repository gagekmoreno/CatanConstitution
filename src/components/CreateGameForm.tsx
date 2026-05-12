import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGameActions } from '../hooks/useGameActions';
import { useGameState } from '../context/GameContext';
import { validatePassphrase, validateDisplayName } from '../lib/validation';
import type { VotingMethod } from '../types';

const VOTING_METHODS: { value: VotingMethod; label: string; desc: string }[] = [
  { value: 'ranked', label: 'Ranked Choice', desc: 'Rank all rules in order of preference' },
  { value: 'fptp', label: 'First Past the Post', desc: 'Pick your one favorite rule' },
  { value: 'approval', label: 'Approval', desc: 'Vote yes/no on each rule' },
  { value: 'score', label: 'Score (1-5)', desc: 'Rate each rule from 1 to 5' },
];

export default function CreateGameForm() {
  const [hostName, setHostName] = useState('');
  const [passphrase, setPassphrase] = useState('');
  const [numWinners, setNumWinners] = useState(1);
  const [maxSubmissions, setMaxSubmissions] = useState(1);
  const [votingMethod, setVotingMethod] = useState<VotingMethod>('ranked');
  const { createGame } = useGameActions();
  const { loading, error } = useGameState();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nameError = validateDisplayName(hostName);
    if (nameError) return;
    const passError = validatePassphrase(passphrase);
    if (passError) return;

    const gameId = await createGame(hostName.trim(), passphrase, numWinners, votingMethod, maxSubmissions);
    if (gameId) {
      navigate(`/game/${gameId}`);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow-md p-6 space-y-4">
      <div>
        <label className="block text-sm font-medium text-stone-600 mb-1">Your Name</label>
        <input
          type="text"
          value={hostName}
          onChange={(e) => setHostName(e.target.value)}
          placeholder="Enter your display name"
          className="w-full px-3 py-2 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
          required
          maxLength={30}
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-stone-600 mb-1">Game Passphrase</label>
        <input
          type="text"
          value={passphrase}
          onChange={(e) => setPassphrase(e.target.value)}
          placeholder="Share this with your group"
          className="w-full px-3 py-2 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
          required
          minLength={3}
        />
        <p className="text-xs text-stone-400 mt-1">Everyone needs this to join</p>
      </div>

      <div>
        <label className="block text-sm font-medium text-stone-600 mb-1">Voting Method</label>
        <div className="space-y-2">
          {VOTING_METHODS.map((m) => (
            <label
              key={m.value}
              className={`flex items-start gap-3 p-3 border rounded-lg cursor-pointer transition-colors ${
                votingMethod === m.value
                  ? 'border-red-500 bg-red-50'
                  : 'border-stone-200 hover:border-stone-300'
              }`}
            >
              <input
                type="radio"
                name="votingMethod"
                value={m.value}
                checked={votingMethod === m.value}
                onChange={() => setVotingMethod(m.value)}
                className="mt-1 accent-red-700"
              />
              <div>
                <span className="font-medium text-stone-700">{m.label}</span>
                <p className="text-xs text-stone-400">{m.desc}</p>
              </div>
            </label>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-stone-600 mb-1">
          Submissions per Player
        </label>
        <select
          value={maxSubmissions}
          onChange={(e) => setMaxSubmissions(Number(e.target.value))}
          className="w-full px-3 py-2 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
        >
          {[1, 2, 3, 5].map((n) => (
            <option key={n} value={n}>
              {n} {n === 1 ? 'rule' : 'rules'}
            </option>
          ))}
          <option value={0}>Unlimited</option>
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium text-stone-600 mb-1">
          Number of Winning Rules
        </label>
        <select
          value={numWinners}
          onChange={(e) => setNumWinners(Number(e.target.value))}
          className="w-full px-3 py-2 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
        >
          {[1, 2, 3, 4, 5].map((n) => (
            <option key={n} value={n}>
              {n} {n === 1 ? 'rule' : 'rules'}
            </option>
          ))}
        </select>
      </div>

      {error && <p className="text-red-600 text-sm">{error}</p>}

      <button
        type="submit"
        disabled={loading}
        className="w-full py-3 bg-red-700 text-white rounded-lg font-medium hover:bg-red-800 disabled:opacity-50 transition-colors"
      >
        {loading ? 'Creating...' : 'Create Game'}
      </button>
    </form>
  );
}
