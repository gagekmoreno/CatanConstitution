import { useEffect, useState } from 'react';
import { useGameState } from '../context/GameContext';
import { useGameActions } from '../hooks/useGameActions';
import { supabase } from '../supabaseClient';
import { tally } from '../lib/tally';
import type { Rule, Vote } from '../types';

export default function VetoView() {
  const { game, players, playerId, gameId } = useGameState();
  const { vetoRule } = useGameActions();
  const [rules, setRules] = useState<Rule[]>([]);
  const [votes, setVotes] = useState<Vote[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!gameId) return;
    Promise.all([
      supabase.from('rules').select('*').eq('game_id', gameId),
      supabase.from('votes').select('*').eq('game_id', gameId),
    ]).then(([rulesRes, votesRes]) => {
      if (rulesRes.data) setRules(rulesRes.data as Rule[]);
      if (votesRes.data) setVotes(votesRes.data as Vote[]);
      setLoading(false);
    });
  }, [gameId]);

  if (!game || loading) {
    return <p className="text-center text-stone-400">Loading veto candidates...</p>;
  }

  const vetoer = players.find((p) => p.bonus_votes > 0);
  const isVetoer = playerId === vetoer?.id;
  const ruleMap = new Map(rules.map((r) => [r.id, r]));

  const ruleIds = rules.map((r) => r.id);
  const result = tally(votes, ruleIds, game.voting_method, game.num_winners + 1);
  const candidates = [...result.winners, ...result.tied];

  const handleVeto = async (ruleId: string) => {
    setSubmitting(true);
    await vetoRule(ruleId);
    setSubmitting(false);
  };

  if (!isVetoer) {
    return (
      <div className="bg-white rounded-lg shadow-md p-6 text-center">
        <h2 className="text-xl font-bold text-red-900 mb-2">Veto Phase</h2>
        <p className="text-stone-500">
          Waiting for <span className="font-medium text-stone-700">{vetoer?.display_name ?? 'the previous winner'}</span> to use their veto...
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <h2 className="text-xl font-bold text-red-900 mb-1">Use Your Veto</h2>
      <p className="text-sm text-stone-500 mb-6">
        As the previous winner, you may veto one rule from the top {candidates.length} candidates.
        The remaining {game.num_winners} will become the winners.
      </p>
      <div className="space-y-3">
        {candidates.map((id) => {
          const rule = ruleMap.get(id);
          if (!rule) return null;
          return (
            <div
              key={id}
              className="flex items-center justify-between p-4 bg-[#e8d5a8] border-2 border-[#c9a020] rounded-lg"
            >
              <div className="min-w-0 flex-1">
                <p className="font-bold text-stone-800 text-lg">{rule.title}</p>
                <p className="text-sm text-stone-600">{rule.description}</p>
              </div>
              <button
                onClick={() => handleVeto(id)}
                disabled={submitting}
                className="ml-4 px-4 py-2 bg-red-700 text-white rounded-lg font-medium hover:bg-red-800 disabled:opacity-50 transition-colors"
              >
                Veto
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
