import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGameActions } from '../hooks/useGameActions';
import { useGameState } from '../context/GameContext';

export default function JoinGameForm() {
  const [gameCode, setGameCode] = useState('');
  const [passphrase, setPassphrase] = useState('');
  const [displayName, setDisplayName] = useState('');
  const { joinGame } = useGameActions();
  const { loading, error } = useGameState();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const success = await joinGame(gameCode.trim(), passphrase, displayName.trim());
    if (success) {
      navigate(`/game/${gameCode.trim().toUpperCase()}`);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow-md p-6 space-y-4">
      <div>
        <label className="block text-sm font-medium text-stone-600 mb-1">Game Code</label>
        <input
          type="text"
          value={gameCode}
          onChange={(e) => setGameCode(e.target.value.toUpperCase())}
          placeholder="e.g. A7K3M2"
          className="w-full px-3 py-2 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 font-mono text-lg tracking-wider text-center uppercase"
          required
          maxLength={6}
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-stone-600 mb-1">Passphrase</label>
        <input
          type="text"
          value={passphrase}
          onChange={(e) => setPassphrase(e.target.value)}
          placeholder="Enter the game passphrase"
          className="w-full px-3 py-2 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
          required
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-stone-600 mb-1">Your Name</label>
        <input
          type="text"
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          placeholder="Enter your display name"
          className="w-full px-3 py-2 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
          required
          maxLength={30}
        />
      </div>

      {error && <p className="text-red-600 text-sm">{error}</p>}

      <button
        type="submit"
        disabled={loading}
        className="w-full py-3 bg-red-700 text-white rounded-lg font-medium hover:bg-red-800 disabled:opacity-50 transition-colors"
      >
        {loading ? 'Joining...' : 'Join Game'}
      </button>
    </form>
  );
}
