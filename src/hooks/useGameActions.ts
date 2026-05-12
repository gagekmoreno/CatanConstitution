import { useCallback } from 'react';
import { supabase } from '../supabaseClient';
import { useGameState, useGameDispatch } from '../context/GameContext';
import { generateGameId } from '../lib/generateGameId';
import type { VotingMethod } from '../types';

export function useGameActions() {
  const state = useGameState();
  const dispatch = useGameDispatch();

  const createGame = useCallback(
    async (
      hostName: string,
      passphrase: string,
      numWinners: number,
      votingMethod: VotingMethod,
      maxSubmissions: number
    ) => {
      dispatch({ type: 'SET_LOADING', loading: true });
      dispatch({ type: 'SET_ERROR', error: null });
      const gameId = generateGameId();

      const { data, error } = await supabase.rpc('create_game', {
        p_game_id: gameId,
        p_passphrase: passphrase,
        p_host_name: hostName,
        p_num_winners: numWinners,
        p_voting_method: votingMethod,
        p_max_submissions: maxSubmissions,
      });

      if (error) {
        dispatch({ type: 'SET_ERROR', error: error.message });
        dispatch({ type: 'SET_LOADING', loading: false });
        return null;
      }

      const result = data as { player_id: string; game_id: string };
      sessionStorage.setItem('playerId', result.player_id);
      sessionStorage.setItem('passphrase', passphrase);
      dispatch({
        type: 'SET_SESSION',
        gameId: result.game_id,
        playerId: result.player_id,
        passphrase,
      });
      dispatch({ type: 'SET_LOADING', loading: false });
      return result.game_id;
    },
    [dispatch]
  );

  const joinGame = useCallback(
    async (gameId: string, passphrase: string, displayName: string) => {
      dispatch({ type: 'SET_LOADING', loading: true });
      dispatch({ type: 'SET_ERROR', error: null });

      const { data, error } = await supabase.rpc('join_game', {
        p_game_id: gameId.toUpperCase(),
        p_passphrase: passphrase,
        p_display_name: displayName,
      });

      if (error) {
        dispatch({ type: 'SET_ERROR', error: error.message });
        dispatch({ type: 'SET_LOADING', loading: false });
        return false;
      }

      const result = data as { player_id: string; game_id: string };
      sessionStorage.setItem('playerId', result.player_id);
      sessionStorage.setItem('passphrase', passphrase);
      dispatch({
        type: 'SET_SESSION',
        gameId: result.game_id,
        playerId: result.player_id,
        passphrase,
      });
      dispatch({ type: 'SET_LOADING', loading: false });
      return true;
    },
    [dispatch]
  );

  const rejoinGame = useCallback(
    async (gameId: string, passphrase: string, displayName: string) => {
      dispatch({ type: 'SET_LOADING', loading: true });
      dispatch({ type: 'SET_ERROR', error: null });

      const { data, error } = await supabase.rpc('rejoin_game', {
        p_game_id: gameId.toUpperCase(),
        p_passphrase: passphrase,
        p_display_name: displayName,
      });

      if (error) {
        dispatch({ type: 'SET_ERROR', error: error.message });
        dispatch({ type: 'SET_LOADING', loading: false });
        return false;
      }

      const result = data as { player_id: string; game_id: string };
      sessionStorage.setItem('playerId', result.player_id);
      sessionStorage.setItem('passphrase', passphrase);
      dispatch({
        type: 'SET_SESSION',
        gameId: result.game_id,
        playerId: result.player_id,
        passphrase,
      });
      dispatch({ type: 'SET_LOADING', loading: false });
      return true;
    },
    [dispatch]
  );

  const advancePhase = useCallback(async () => {
    if (!state.gameId || !state.playerId || !state.passphrase) return;
    dispatch({ type: 'SET_ERROR', error: null });

    const { error } = await supabase.rpc('advance_phase', {
      p_game_id: state.gameId,
      p_passphrase: state.passphrase,
      p_player_id: state.playerId,
    });

    if (error) {
      dispatch({ type: 'SET_ERROR', error: error.message });
    }
  }, [state.gameId, state.playerId, state.passphrase, dispatch]);

  const submitRule = useCallback(
    async (title: string, description: string): Promise<string | false> => {
      if (!state.gameId || !state.playerId || !state.passphrase) return false;
      dispatch({ type: 'SET_ERROR', error: null });

      const { data, error } = await supabase.rpc('submit_rule', {
        p_game_id: state.gameId,
        p_passphrase: state.passphrase,
        p_player_id: state.playerId,
        p_title: title,
        p_description: description,
      });

      if (error) {
        dispatch({ type: 'SET_ERROR', error: error.message });
        return false;
      }

      const result = data as { rule_id: string };
      const ruleId = result.rule_id;
      dispatch({ type: 'ADD_MY_RULE', ruleId });
      const key = `myRuleIds:${state.gameId}`;
      const existing = JSON.parse(sessionStorage.getItem(key) || '[]') as string[];
      if (!existing.includes(ruleId)) {
        existing.push(ruleId);
        sessionStorage.setItem(key, JSON.stringify(existing));
      }
      return ruleId;
    },
    [state.gameId, state.playerId, state.passphrase, dispatch]
  );

  const castVote = useCallback(
    async (voteData: unknown) => {
      if (!state.gameId || !state.playerId || !state.passphrase) return false;
      dispatch({ type: 'SET_ERROR', error: null });

      const { error } = await supabase.rpc('cast_vote', {
        p_game_id: state.gameId,
        p_passphrase: state.passphrase,
        p_player_id: state.playerId,
        p_vote_data: voteData,
      });

      if (error) {
        dispatch({ type: 'SET_ERROR', error: error.message });
        return false;
      }
      return true;
    },
    [state.gameId, state.playerId, state.passphrase, dispatch]
  );

  const setBonusVotes = useCallback(
    async (targetPlayerId: string, bonusVotes: number) => {
      if (!state.gameId || !state.playerId || !state.passphrase) return false;
      dispatch({ type: 'SET_ERROR', error: null });

      const { error } = await supabase.rpc('set_bonus_votes', {
        p_game_id: state.gameId,
        p_passphrase: state.passphrase,
        p_host_id: state.playerId,
        p_target_player_id: targetPlayerId,
        p_bonus_votes: bonusVotes,
      });

      if (error) {
        dispatch({ type: 'SET_ERROR', error: error.message });
        return false;
      }
      return true;
    },
    [state.gameId, state.playerId, state.passphrase, dispatch]
  );

  const vetoRule = useCallback(
    async (ruleId: string) => {
      if (!state.gameId || !state.playerId || !state.passphrase) return false;
      dispatch({ type: 'SET_ERROR', error: null });

      const { error } = await supabase.rpc('veto_rule', {
        p_game_id: state.gameId,
        p_passphrase: state.passphrase,
        p_player_id: state.playerId,
        p_rule_id: ruleId,
      });

      if (error) {
        dispatch({ type: 'SET_ERROR', error: error.message });
        return false;
      }
      return true;
    },
    [state.gameId, state.playerId, state.passphrase, dispatch]
  );

  return { createGame, joinGame, rejoinGame, advancePhase, submitRule, castVote, setBonusVotes, vetoRule };
}
