import { useState } from 'react';
import CreateGameForm from '../components/CreateGameForm';
import JoinGameForm from '../components/JoinGameForm';
import RejoinForm from '../components/RejoinForm';

export default function HomePage() {
  const [mode, setMode] = useState<'choose' | 'create' | 'join' | 'rejoin'>('choose');

  return (
    <div className="flex flex-col items-center justify-center min-h-dvh p-4">
      <div className="max-w-lg w-full">
        <h1 className="text-4xl font-bold text-center mb-2 text-red-900">
          Catan House Rules
        </h1>
        <p className="text-center text-stone-500 mb-8">
          Submit and vote on house rules anonymously
        </p>

        {mode === 'choose' && (
          <div className="space-y-4">
            <button
              onClick={() => setMode('create')}
              className="w-full py-4 px-6 bg-red-700 text-white rounded-lg font-medium hover:bg-red-800 transition-colors"
            >
              Create a Game
            </button>
            <button
              onClick={() => setMode('join')}
              className="w-full py-4 px-6 bg-white border-2 border-red-700 text-red-700 rounded-lg font-medium hover:bg-red-50 transition-colors"
            >
              Join a Game
            </button>
            <button
              onClick={() => setMode('rejoin')}
              className="w-full py-4 px-6 bg-white border-2 border-stone-300 text-stone-500 rounded-lg font-medium hover:bg-stone-50 transition-colors"
            >
              Rejoin a Game
            </button>
          </div>
        )}

        {mode === 'create' && (
          <>
            <CreateGameForm />
            <button
              onClick={() => setMode('choose')}
              className="mt-4 w-full text-center text-stone-400 hover:text-stone-600"
            >
              Back
            </button>
          </>
        )}

        {mode === 'join' && (
          <>
            <JoinGameForm />
            <button
              onClick={() => setMode('choose')}
              className="mt-4 w-full text-center text-stone-400 hover:text-stone-600"
            >
              Back
            </button>
          </>
        )}

        {mode === 'rejoin' && (
          <>
            <RejoinHomeForm />
            <button
              onClick={() => setMode('choose')}
              className="mt-4 w-full text-center text-stone-400 hover:text-stone-600"
            >
              Back
            </button>
          </>
        )}
      </div>
    </div>
  );
}

function RejoinHomeForm() {
  const [gameCode, setGameCode] = useState('');

  if (!gameCode) {
    return (
      <div className="bg-white rounded-lg shadow-md p-6 space-y-4">
        <div>
          <label className="block text-sm font-medium text-stone-600 mb-1">Game Code</label>
          <input
            type="text"
            id="rejoinCode"
            placeholder="e.g. A7K3M2"
            className="w-full px-3 py-2 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 font-mono text-lg tracking-wider text-center uppercase"
            maxLength={6}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                const input = e.currentTarget;
                if (input.value.trim()) setGameCode(input.value.trim().toUpperCase());
              }
            }}
          />
        </div>
        <button
          onClick={() => {
            const input = document.getElementById('rejoinCode') as HTMLInputElement;
            if (input?.value.trim()) setGameCode(input.value.trim().toUpperCase());
          }}
          className="w-full py-3 bg-red-700 text-white rounded-lg font-medium hover:bg-red-800 transition-colors"
        >
          Next
        </button>
      </div>
    );
  }

  return <RejoinForm gameId={gameCode} />;
}
