import React, { useState } from 'react';
import { GameStats } from '../types';

interface UIOverlayProps {
  stats: GameStats;
  onSpawn: (text: string) => void;
}

export const UIOverlay: React.FC<UIOverlayProps> = ({ stats, onSpawn }) => {
  const [inputText, setInputText] = useState('');

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    onSpawn(inputText.trim());
    setInputText('');
  };

  return (
    <div className="absolute inset-0 pointer-events-none z-10 flex flex-col justify-between p-4 md:p-6 overflow-hidden">
      
      {/* --- TOP HUD --- */}
      <div className="flex justify-between items-start w-full">
        {/* Stats Panel */}
        <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded p-4 flex flex-col gap-2 border-l-4 border-[#ccff00] shadow-[0_0_15px_rgba(0,0,0,0.5)]">
          <div className="flex justify-between min-w-[140px] text-sm uppercase font-bold tracking-widest text-gray-300">
            Score <span className="text-[#ccff00] drop-shadow-[0_0_8px_rgba(204,255,0,0.6)] ml-4">{stats.score.toString().padStart(5, '0')}</span>
          </div>
          <div className="flex justify-between min-w-[140px] text-sm uppercase font-bold tracking-widest text-gray-300">
            Hits <span className="text-[#ccff00] drop-shadow-[0_0_8px_rgba(204,255,0,0.6)] ml-4">{stats.hits}</span>
          </div>
          <div className="flex justify-between min-w-[140px] text-sm uppercase font-bold tracking-widest text-gray-300">
            Mode <span className="text-[#00f3ff] ml-4">ZEN</span>
          </div>
        </div>

        {/* Title Block */}
        <div className="text-right pointer-events-auto">
          <h1 className="text-2xl md:text-4xl text-white font-bold italic tracking-wider m-0 glitch-text" data-text="NEON_CRUSHER">
            NEON<span className="text-[#bf00ff]">_CRUSHER</span>
          </h1>
          <div className="text-[10px] md:text-xs text-white/60 tracking-[0.2em] mt-1">
            PROTOCOL // V3.0
          </div>
        </div>
      </div>

      {/* --- CENTER COMBO --- */}
      <div className={`absolute top-1/4 left-1/2 -translate-x-1/2 text-center transition-all duration-200 pointer-events-none ${stats.combo > 1 ? 'opacity-100 scale-110' : 'opacity-0 scale-90'}`}>
        <div className="text-6xl md:text-8xl font-black italic text-[#ff2a6d] drop-shadow-[4px_4px_0_#fff]">
          x{stats.combo}
        </div>
        <div className="text-lg text-white font-bold tracking-[0.5em] mt-2 animate-pulse">
          COMBO!
        </div>
      </div>

      {/* --- BOTTOM CONTROLS --- */}
      <div className="w-full max-w-lg mx-auto pointer-events-auto relative">
        <form onSubmit={handleSubmit} className="flex gap-2 bg-white/5 backdrop-blur-xl border border-white/10 p-2 md:p-3 rounded-xl shadow-2xl border-b-4 border-[#bf00ff]">
          <input 
            type="text" 
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Type your worry..." 
            maxLength={12}
            className="flex-1 bg-black/40 border border-white/10 text-white px-4 py-3 rounded-lg outline-none font-mono focus:border-[#00f3ff] focus:shadow-[0_0_15px_rgba(0,243,255,0.2)] transition-all placeholder:text-white/30"
          />
          <button 
            type="submit"
            className="btn-shine relative bg-[#bf00ff] text-white font-bold uppercase tracking-wider px-6 md:px-8 py-3 rounded-lg overflow-hidden hover:-translate-y-0.5 active:translate-y-0 transition-transform shadow-[0_4px_15px_rgba(191,0,255,0.4)]"
          >
            Upload
          </button>
        </form>
      </div>

      {/* --- FEVER BAR --- */}
      <div className="absolute bottom-0 left-0 w-full h-1.5 bg-[#111]">
        <div 
          className="h-full bg-gradient-to-r from-[#ccff00] via-[#00f3ff] to-[#bf00ff] shadow-[0_0_20px_#00f3ff] transition-[width] duration-100 ease-linear"
          style={{ width: `${stats.fever}%` }}
        ></div>
      </div>

    </div>
  );
};