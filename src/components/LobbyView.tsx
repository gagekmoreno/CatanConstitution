import { useGameState } from '../context/GameContext';
import { useGameActions } from '../hooks/useGameActions';
import PlayerList from './PlayerList';
import HostControls from './HostControls';

export default function LobbyView() {
  const { game, players, playerId } = useGameState();
  const { setBonusVotes } = useGameActions();

  if (!game) return null;

  const currentPlayer = players.find((p) => p.id === playerId);
  const isHost = currentPlayer?.is_host ?? false;

  const handleToggleBonusVote = (targetId: string, currentBonus: number) => {
    setBonusVotes(targetId, currentBonus > 0 ? 0 : 1);
  };

  const votingLabels: Record<string, string> = {
    ranked: 'Ranked Choice',
    fptp: 'First Past the Post',
    approval: 'Approval',
    score: 'Score (1-5)',
  };

  return (
    <div>
      <div className="bg-white rounded-lg shadow-md p-6 mb-4">
        <h2 className="text-lg font-bold text-stone-700 mb-3">Share this code with your group</h2>
        <div className="bg-[#e8d5a8] border-2 border-dashed border-[#c9b078] rounded-lg p-4 text-center">
          <span className="text-3xl font-mono font-bold text-red-800 tracking-widest select-all">
            {game.id}
          </span>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-3 text-sm">
          <div className="bg-stone-50 rounded-lg p-3">
            <span className="text-stone-400">Voting</span>
            <p className="font-medium text-stone-700">{votingLabels[game.voting_method]}</p>
          </div>
          <div className="bg-stone-50 rounded-lg p-3">
            <span className="text-stone-400">Winners</span>
            <p className="font-medium text-stone-700">
              {game.num_winners} {game.num_winners === 1 ? 'rule' : 'rules'}
            </p>
          </div>
          <div className="bg-stone-50 rounded-lg p-3">
            <span className="text-stone-400">Submissions</span>
            <p className="font-medium text-stone-700">
              {game.max_submissions === 0 ? 'Unlimited' : `${game.max_submissions} per player`}
            </p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-lg font-bold text-stone-700 mb-1">
          Players ({players.length})
        </h2>
        {isHost && (
          <p className="text-xs text-stone-400 mb-3">
            Tap "Prev. winner" to give a player a bonus vote
          </p>
        )}
        <PlayerList
          players={players}
          currentPlayerId={playerId}
          phase={game.phase}
          isHost={isHost}
          onToggleBonusVote={handleToggleBonusVote}
        />
      </div>

      <HostControls />
    </div>
  );
}
