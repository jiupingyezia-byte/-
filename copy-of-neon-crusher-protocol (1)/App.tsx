import React, { useState, useEffect, useRef } from 'react';
import { GameCanvas, GameCanvasHandle } from './components/GameCanvas';
import { UIOverlay } from './components/UIOverlay';
import { GameStats } from './types';

function App() {
  const [dimensions, setDimensions] = useState({ width: window.innerWidth, height: window.innerHeight });
  const [stats, setStats] = useState<GameStats>({ score: 0, hits: 0, combo: 0, fever: 0 });
  const gameRef = useRef<GameCanvasHandle>(null);

  useEffect(() => {
    const handleResize = () => {
      setDimensions({ width: window.innerWidth, height: window.innerHeight });
    };
    window.addEventListener('resize', handleResize);
    
    // Auto-spawn first ball
    const timer = setTimeout(() => {
        gameRef.current?.spawnBall("START");
    }, 500);

    return () => {
        window.removeEventListener('resize', handleResize);
        clearTimeout(timer);
    };
  }, []);

  const handleSpawn = (text: string) => {
    gameRef.current?.spawnBall(text || undefined);
  };

  return (
    <div className="relative w-full h-screen bg-[#050505] overflow-hidden select-none">
      <GameCanvas 
        ref={gameRef}
        width={dimensions.width} 
        height={dimensions.height} 
        onStatsUpdate={setStats} 
      />
      <UIOverlay 
        stats={stats} 
        onSpawn={handleSpawn} 
      />
    </div>
  );
}

export default App;