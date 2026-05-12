import { HashRouter, Routes, Route } from 'react-router-dom';
import { GameProvider } from './context/GameContext';
import HomePage from './pages/HomePage';
import GamePage from './pages/GamePage';

function App() {
  return (
    <GameProvider>
      <HashRouter>
        <div className="min-h-dvh bg-[#f0dbb4] text-stone-800">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/game/:gameId" element={<GamePage />} />
          </Routes>
        </div>
      </HashRouter>
    </GameProvider>
  );
}

export default App;
