import { useEffect, useState, useMemo } from 'react';
import { useGameState } from '../context/GameContext';
import { useGameActions } from '../hooks/useGameActions';
import { supabase } from '../supabaseClient';
import type { Rule } from '../types';
import RankedVote from './voting/RankedVote';
import FPTPVote from './voting/FPTPVote';
import ApprovalVote from './voting/ApprovalVote';
import ScoreVote from './voting/ScoreVote';
import PlayerList from './PlayerList';
import HostControls from './HostControls';

export default function VoteView() {
  const { game, players, playerId, gameId } = useGameState();
  const { castVote } = useGameActions();
  const [rules, setRules] = useState<Rule[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [loadingRules, setLoadingRules] = useState(true);

  const currentPlayer = players.find((p) => p.id === playerId);
  const votesAllowed = 1 + (currentPlayer?.bonus_votes ?? 0);
  const votesCast = currentPlayer?.vote_count ?? 0;
  const canVote = votesCast < votesAllowed;
  const doneCount = players.filter((p) => p.vote_count >= 1 + p.bonus_votes).length;

  useEffect(() => {
    if (!gameId) return;
    supabase
      .from('rules')
      .select('*')
      .eq('game_id', gameId)
      .then(({ data }) => {
        if (data) setRules(data as Rule[]);
        setLoadingRules(false);
      });
  }, [gameId]);

  const shuffledRules = useMemo(() => {
    const copy = [...rules];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }, [rules]);

  if (!game) return null;

  const handleVote = async (voteData: unknown) => {
    setSubmitting(true);
    await castVote(voteData);
    setSubmitting(false);
  };

  if (loadingRules) {
    return <p className="text-center text-stone-400">Loading rules...</p>;
  }

  const renderVotingUI = () => (
    <>
      {game.voting_method === 'ranked' && (
        <RankedVote rules={shuffledRules} onSubmit={handleVote} submitting={submitting} />
      )}
      {game.voting_method === 'fptp' && (
        <FPTPVote rules={shuffledRules} onSubmit={handleVote} submitting={submitting} />
      )}
      {game.voting_method === 'approval' && (
        <ApprovalVote rules={shuffledRules} onSubmit={handleVote} submitting={submitting} />
      )}
      {game.voting_method === 'score' && (
        <ScoreVote rules={shuffledRules} onSubmit={handleVote} submitting={submitting} />
      )}
    </>
  );

  return (
    <div>
      {canVote ? (
        <div className="bg-white rounded-lg shadow-md p-6 mb-4">
          <h2 className="text-lg font-bold text-stone-700 mb-1">
            {votesCast > 0 ? `Cast Bonus Vote (${votesCast + 1}/${votesAllowed})` : 'Cast Your Vote'}
          </h2>
          <p className="text-sm text-stone-400 mb-4">
            {votesAllowed > 1
              ? `You have ${votesAllowed} votes (previous winner bonus). Vote ${votesCast + 1} of ${votesAllowed}.`
              : 'Your vote is anonymous.'}
          </p>
          {renderVotingUI()}
        </div>
      ) : (
        <div className="bg-green-50 border border-green-200 rounded-lg p-6 text-center mb-4">
          <p className="text-green-700 font-medium">
            {votesAllowed > 1 ? `All ${votesAllowed} votes cast!` : 'Your vote has been cast!'}
          </p>
          <p className="text-sm text-green-600 mt-1">Waiting for other players...</p>
        </div>
      )}

      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-lg font-bold text-stone-700 mb-1">Progress</h2>
        <div className="w-full bg-stone-200 rounded-full h-2 mb-4">
          <div
            className="bg-red-600 h-2 rounded-full transition-all duration-500"
            style={{ width: `${(doneCount / players.length) * 100}%` }}
          />
        </div>
        <PlayerList players={players} currentPlayerId={playerId} phase={game.phase} />
      </div>

      <HostControls />
    </div>
  );
}
