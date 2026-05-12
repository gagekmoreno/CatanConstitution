import { useGameState } from '../context/GameContext';
import { useGameActions } from '../hooks/useGameActions';

export default function HostControls() {
  const { game, players, playerId } = useGameState();
  const { advancePhase } = useGameActions();

  if (!game || !playerId) return null;

  const currentPlayer = players.find((p) => p.id === playerId);
  if (!currentPlayer?.is_host) return null;

  const playerCount = players.length;
  const submittedCount = players.filter((p) => p.submission_count > 0).length;
  const votedCount = players.filter((p) => p.vote_count >= 1).length;

  let buttonText = '';
  let disabled = false;
  let hint = '';

  switch (game.phase) {
    case 'lobby':
      buttonText = 'Start Submissions';
      disabled = playerCount < 2;
      hint = disabled ? 'Need at least 2 players' : `${playerCount} players ready`;
      break;
    case 'submit':
      buttonText = 'Start Voting';
      disabled = submittedCount < playerCount;
      hint = `${submittedCount}/${playerCount} submitted`;
      break;
    case 'vote':
      buttonText = 'Show Results';
      disabled = votedCount < playerCount;
      hint = `${votedCount}/${playerCount} voted`;
      break;
    case 'veto':
    default:
      return null;
  }

  return (
    <div className="mt-6 p-4 bg-[#e8d5a8] border border-[#c9b078] rounded-lg">
      <p className="text-sm text-stone-600 mb-2">{hint}</p>
      <button
        onClick={advancePhase}
        disabled={disabled}
        className="w-full py-3 bg-red-700 text-white rounded-lg font-medium hover:bg-red-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
      >
        {buttonText}
      </button>
    </div>
  );
}
