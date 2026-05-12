import { useState } from 'react';
import { useGameState } from '../context/GameContext';
import { useGameActions } from '../hooks/useGameActions';
import PlayerList from './PlayerList';
import HostControls from './HostControls';

export default function SubmitView() {
  const { game, players, playerId } = useGameState();
  const { submitRule } = useGameActions();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!game) return null;

  const currentPlayer = players.find((p) => p.id === playerId);
  const myCount = currentPlayer?.submission_count ?? 0;
  const maxSubs = game.max_submissions;
  const canSubmitMore = maxSubs === 0 || myCount < maxSubs;
  const submittedCount = players.filter((p) => p.submission_count > 0).length;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    const success = await submitRule(title.trim(), description.trim());
    if (success) {
      setTitle('');
      setDescription('');
    }
    setSubmitting(false);
  };

  const limitLabel = maxSubs === 0 ? 'Unlimited' : `${myCount}/${maxSubs}`;

  return (
    <div>
      {canSubmitMore ? (
        <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow-md p-6 mb-4">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-stone-700">Submit a House Rule</h2>
            <span className="text-sm text-stone-400">{limitLabel} submitted</span>
          </div>
          <p className="text-sm text-stone-400 mb-4">
            Your submissions are anonymous. No one will know which rules are yours.
          </p>

          <div className="mb-4">
            <label className="block text-sm font-medium text-stone-600 mb-1">Rule Name</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. The Robin Hood Rule"
              className="w-full px-3 py-2 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
              required
              maxLength={100}
            />
          </div>

          <div className="mb-4">
            <label className="block text-sm font-medium text-stone-600 mb-1">Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe how the rule works..."
              className="w-full px-3 py-2 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 h-32 resize-none"
              required
              maxLength={1000}
            />
            <p className="text-xs text-stone-400 mt-1">{description.length}/1000</p>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 bg-red-700 text-white rounded-lg font-medium hover:bg-red-800 disabled:opacity-50 transition-colors"
          >
            {submitting ? 'Submitting...' : myCount > 0 ? 'Submit Another Rule' : 'Submit Rule'}
          </button>
        </form>
      ) : (
        <div className="bg-green-50 border border-green-200 rounded-lg p-6 text-center mb-4">
          <p className="text-green-700 font-medium">
            {myCount === 1 ? 'Your rule has been submitted!' : `All ${myCount} rules submitted!`}
          </p>
          <p className="text-sm text-green-600 mt-1">Waiting for other players...</p>
        </div>
      )}

      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-lg font-bold text-stone-700 mb-1">Progress</h2>
        <div className="w-full bg-stone-200 rounded-full h-2 mb-4">
          <div
            className="bg-red-600 h-2 rounded-full transition-all duration-500"
            style={{ width: `${(submittedCount / players.length) * 100}%` }}
          />
        </div>
        <PlayerList players={players} currentPlayerId={playerId} phase={game.phase} />
      </div>

      <HostControls />
    </div>
  );
}
