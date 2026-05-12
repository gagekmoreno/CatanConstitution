import { useEffect } from 'react';
import { supabase } from '../supabaseClient';
import { useGameState, useGameDispatch } from '../context/GameContext';
import type { Game, Player, Rule, Vote } from '../types';
import { tally } from '../lib/tally';

export function useSupabaseSubscription() {
  const { gameId, game } = useGameState();
  const dispatch = useGameDispatch();

  useEffect(() => {
    if (!gameId) return;

    async function fetchState() {
      const [gameRes, playersRes] = await Promise.all([
        supabase.from('games').select('*').eq('id', gameId).single(),
        supabase.from('players').select('*').eq('game_id', gameId).order('joined_at'),
      ]);

      if (gameRes.data) dispatch({ type: 'SET_GAME', game: gameRes.data as Game });
      if (playersRes.data) dispatch({ type: 'SET_PLAYERS', players: playersRes.data as Player[] });
    }

    fetchState();

    const channel = supabase
      .channel(`game-${gameId}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'games', filter: `id=eq.${gameId}` },
        (payload) => {
          dispatch({ type: 'SET_GAME', game: payload.new as Game });
        }
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'players', filter: `game_id=eq.${gameId}` },
        (payload) => {
          dispatch({ type: 'ADD_PLAYER', player: payload.new as Player });
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'players', filter: `game_id=eq.${gameId}` },
        (payload) => {
          dispatch({ type: 'UPDATE_PLAYER', player: payload.new as Player });
        }
      )
      .subscribe();

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') fetchState();
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      supabase.removeChannel(channel);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [gameId, dispatch]);

  useEffect(() => {
    if (!gameId || !game) return;

    if (game.phase === 'vote' || game.phase === 'veto' || game.phase === 'results') {
      supabase
        .from('rules')
        .select('*')
        .eq('game_id', gameId)
        .then(({ data }) => {
          if (data) dispatch({ type: 'SET_RULES', rules: data as Rule[] });
        });
    }

    if (game.phase === 'results') {
      supabase
        .from('votes')
        .select('*')
        .eq('game_id', gameId)
        .then(({ data }) => {
          if (data) {
            const votes = data as Vote[];
            dispatch({ type: 'SET_VOTES', votes });

            supabase
              .from('rules')
              .select('*')
              .eq('game_id', gameId)
              .then(({ data: rulesData }) => {
                if (rulesData) {
                  const rules = rulesData as Rule[];
                  let ruleIds = rules.map((r) => r.id);
                  if (game.vetoed_rule_id) {
                    ruleIds = ruleIds.filter((id) => id !== game.vetoed_rule_id);
                  }
                  dispatch({ type: 'SET_RULES', rules });
                  const results = tally(votes, ruleIds, game.voting_method, game.num_winners);
                  dispatch({ type: 'SET_RESULTS', results });
                }
              });
          }
        });
    }
  }, [gameId, game?.phase, game?.voting_method, game?.num_winners, game?.vetoed_rule_id, dispatch]);
}
