import { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useGameState, useGameDispatch } from '../context/GameContext';
import { useSupabaseSubscription } from '../hooks/useSupabaseSubscription';
import LobbyView from '../components/LobbyView';
import SubmitView from '../components/SubmitView';
import VoteView from '../components/VoteView';
import VetoView from '../components/VetoView';
import ResultsView from '../components/ResultsView';
import PhaseIndicator from '../components/PhaseIndicator';
import RejoinForm from '../components/RejoinForm';

export default function GamePage() {
  const { gameId } = useParams<{ gameId: string }>();
  const { game, playerId, passphrase, error } = useGameState();
  const dispatch = useGameDispatch();
  const navigate = useNavigate();

  const goHome = () => {
    if (gameId) sessionStorage.removeItem(`myRuleIds:${gameId}`);
    dispatch({ type: 'RESET' });
    sessionStorage.removeItem('playerId');
    sessionStorage.removeItem('passphrase');
    navigate('/');
  };

  useEffect(() => {
    if (gameId && !playerId) {
      const storedPlayerId = sessionStorage.getItem('playerId');
      const storedPassphrase = sessionStorage.getItem('passphrase');
      if (storedPlayerId && storedPassphrase) {
        dispatch({
          type: 'SET_SESSION',
          gameId,
          playerId: storedPlayerId,
          passphrase: storedPassphrase,
        });
      }
    } else if (gameId && !passphrase) {
      dispatch({ type: 'SET_SESSION', gameId, playerId: playerId!, passphrase: '' });
    }
    if (gameId) {
      const stored = sessionStorage.getItem(`myRuleIds:${gameId}`);
      if (stored) {
        dispatch({ type: 'SET_MY_RULES', ruleIds: JSON.parse(stored) });
      }
    }
  }, [gameId, playerId, passphrase, dispatch]);

  useEffect(() => {
    if (gameId) {
      dispatch({ type: 'SET_SESSION', gameId, playerId: playerId ?? '', passphrase: passphrase ?? '' });
    }
  }, [gameId]);

  useSupabaseSubscription();

  if (!playerId || !passphrase) {
    return (
      <div className="flex flex-col items-center justify-center min-h-dvh p-4">
        <div className="max-w-lg w-full">
          <h2 className="text-2xl font-bold text-center mb-4 text-red-900">
            Rejoin Game
          </h2>
          <p className="text-center text-stone-500 mb-6">
            Enter your name and passphrase to rejoin game <span className="font-mono font-bold">{gameId}</span>
          </p>
          <RejoinForm gameId={gameId!} />
        </div>
      </div>
    );
  }

  if (!game) {
    return (
      <div className="flex items-center justify-center min-h-dvh">
        <p className="text-stone-400">Loading game...</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center min-h-dvh p-4 pt-8">
      <div className="max-w-4xl w-full">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-red-900">
            Game <span className="font-mono">{game.id}</span>
          </h1>
          <button
            onClick={goHome}
            className="text-sm text-stone-400 hover:text-stone-600 transition-colors"
          >
            Leave Game
          </button>
        </div>

        <PhaseIndicator currentPhase={game.phase} />

        {error && (
          <div className="bg-red-100 border border-red-300 text-red-700 rounded-lg p-3 mb-4">
            {error}
          </div>
        )}

        {game.phase === 'lobby' && <LobbyView />}
        {game.phase === 'submit' && <SubmitView />}
        {game.phase === 'vote' && <VoteView />}
        {game.phase === 'veto' && <VetoView />}
        {game.phase === 'results' && <ResultsView />}
      </div>
    </div>
  );
}
