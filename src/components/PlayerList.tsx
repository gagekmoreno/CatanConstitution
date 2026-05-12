import type { Player, Phase } from '../types';

interface Props {
  players: Player[];
  currentPlayerId: string | null;
  phase: Phase;
  isHost?: boolean;
  onToggleBonusVote?: (playerId: string, currentBonus: number) => void;
}

export default function PlayerList({ players, currentPlayerId, phase, isHost, onToggleBonusVote }: Props) {
  return (
    <ul className="space-y-2">
      {players.map((player) => (
        <li
          key={player.id}
          className={`flex items-center justify-between p-3 rounded-lg ${
            player.id === currentPlayerId ? 'bg-orange-100 border border-orange-300' : 'bg-white border border-stone-200'
          }`}
        >
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-medium text-stone-700">{player.display_name}</span>
            {player.is_host && (
              <span className="text-xs bg-red-100 text-red-800 px-2 py-0.5 rounded-full">
                Host
              </span>
            )}
            {player.bonus_votes > 0 && (
              <span className="text-xs bg-yellow-100 text-yellow-800 px-2 py-0.5 rounded-full">
                +{player.bonus_votes} vote
              </span>
            )}
            {player.id === currentPlayerId && (
              <span className="text-xs text-stone-400">(you)</span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {phase === 'lobby' && isHost && onToggleBonusVote && (
              <button
                onClick={() => onToggleBonusVote(player.id, player.bonus_votes)}
                className={`text-xs px-2 py-1 rounded-full border transition-colors ${
                  player.bonus_votes > 0
                    ? 'bg-yellow-100 border-yellow-300 text-yellow-800 hover:bg-yellow-200'
                    : 'bg-stone-50 border-stone-200 text-stone-400 hover:bg-stone-100'
                }`}
                title={player.bonus_votes > 0 ? 'Remove bonus vote' : 'Give bonus vote (previous winner)'}
              >
                {player.bonus_votes > 0 ? 'Remove bonus' : 'Prev. winner'}
              </button>
            )}
            {phase === 'submit' && (
              <span className={`text-xs px-2 py-1 rounded-full ${
                player.submission_count > 0 ? 'bg-green-100 text-green-700' : 'bg-stone-100 text-stone-400'
              }`}>
                {player.submission_count > 0 ? `${player.submission_count} submitted` : 'Pending'}
              </span>
            )}
            {phase === 'vote' && (
              <span className={`text-xs px-2 py-1 rounded-full ${
                player.vote_count >= 1 + player.bonus_votes ? 'bg-green-100 text-green-700' : 'bg-stone-100 text-stone-400'
              }`}>
                {player.vote_count >= 1 + player.bonus_votes
                  ? 'Voted'
                  : `${player.vote_count}/${1 + player.bonus_votes}`}
              </span>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
