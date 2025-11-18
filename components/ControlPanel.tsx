import React, { useState } from 'react';
import { VisualTheme } from '../types';

interface ControlPanelProps {
  onFileUpload: (event: React.ChangeEvent<HTMLInputElement>) => void;
  togglePlay: () => void;
  isPlaying: boolean;
  trackName: string;
  themes: VisualTheme[];
  currentTheme: VisualTheme;
  onSetTheme: (theme: VisualTheme) => void;
  hueShift: number;
  onSetHueShift: (val: number) => void;
}

const ControlPanel: React.FC<ControlPanelProps> = ({ 
  onFileUpload, 
  togglePlay, 
  isPlaying, 
  trackName,
  themes,
  currentTheme,
  onSetTheme,
  hueShift,
  onSetHueShift
}) => {
  const [showSettings, setShowSettings] = useState(false);

  const primaryColor = `hsl(${(currentTheme.primaryHue + hueShift) % 360}, 100%, 50%)`;

  return (
    <div className="fixed bottom-0 left-0 w-full z-30">
      
      {/* Settings Drawer (Slides Up) */}
      <div className={`
        w-full bg-black/95 border-t border-white/10 transition-all duration-500 ease-out overflow-hidden
        ${showSettings ? 'max-h-80 opacity-100' : 'max-h-0 opacity-0'}
      `}>
        <div className="max-w-5xl mx-auto px-6 py-8 flex flex-col md:flex-row gap-10">
          
          {/* Themes */}
          <div className="flex-1">
            <h3 className="text-[10px] font-display uppercase tracking-widest text-gray-500 mb-4 border-b border-white/10 pb-1">Navigation Theme</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {themes.map(t => (
                <button
                  key={t.name}
                  onClick={() => onSetTheme(t)}
                  className={`
                    px-4 py-3 text-[10px] font-bold uppercase tracking-wider border transition-all duration-300
                    ${currentTheme.name === t.name 
                      ? `border-[${primaryColor}] bg-white/5 text-white shadow-[0_0_15px_-5px_rgba(255,255,255,0.3)]` 
                      : 'border-white/10 text-gray-500 hover:border-white/30 hover:text-gray-300'}
                  `}
                  style={{ borderColor: currentTheme.name === t.name ? primaryColor : undefined }}
                >
                  {t.name}
                </button>
              ))}
            </div>
          </div>

          {/* Color Customization */}
          <div className="flex-1 md:max-w-xs">
            <h3 className="text-[10px] font-display uppercase tracking-widest text-gray-500 mb-4 border-b border-white/10 pb-1">Spectrum Shift</h3>
            <div className="relative h-8 flex items-center">
                <input 
                type="range" 
                min="0" 
                max="360" 
                value={hueShift} 
                onChange={(e) => onSetHueShift(Number(e.target.value))}
                className="w-full h-1 bg-gray-800 rounded-full appearance-none cursor-pointer z-10"
                style={{
                    backgroundImage: 'linear-gradient(to right, #333, #333)' // handled by overlay
                }}
                />
                <div className="absolute inset-0 rounded-full opacity-50 pointer-events-none h-1 top-3.5" 
                    style={{ backgroundImage: 'linear-gradient(to right, red, orange, yellow, green, cyan, blue, violet, red)' }} 
                />
                {/* Thumb indicator handled by browser default for now, customized via CSS usually */}
            </div>
            <div className="flex justify-between text-[10px] text-gray-500 font-mono mt-2">
              <span>0°</span>
              <span style={{ color: primaryColor }}>DELTA: {hueShift}°</span>
              <span>360°</span>
            </div>
          </div>

        </div>
      </div>

      {/* Main Dashboard Bar */}
      <div className="relative bg-black border-t border-white/10 shadow-[0_-10px_40px_-10px_rgba(0,0,0,0.8)]">
        {/* Accent Line */}
        <div className="absolute top-0 left-0 h-[1px] w-full bg-gradient-to-r from-transparent via-white/30 to-transparent" />
        
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-stretch">
          
          {/* Track Info Display */}
          <div className="flex-1 p-4 md:p-5 flex flex-col justify-center md:border-r border-white/5 bg-white/[0.02]">
            <h2 className="font-display text-[10px] tracking-[0.2em] uppercase mb-1 flex items-center gap-2" style={{ color: primaryColor }}>
                <span className={`w-1.5 h-1.5 rounded-full ${isPlaying ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`}></span>
                Audio Source
            </h2>
            <p className="text-white font-mono text-lg truncate tracking-wide opacity-90">
              {trackName || "NO SIGNAL INPUT"}
            </p>
          </div>

          {/* Controls Area */}
          <div className="flex items-center gap-0">
            
            {/* Settings Toggle */}
            <button 
               onClick={() => setShowSettings(!showSettings)}
               className={`
                 h-full px-6 border-l border-white/5 hover:bg-white/5 transition-colors group flex flex-col justify-center items-center gap-1
                 ${showSettings ? 'bg-white/10' : ''}
               `}
               title="Mission Config"
            >
               <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5 text-gray-400 group-hover:text-white transition-colors">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 6h9.75M10.5 6a1.5 1.5 0 1 1-3 0m3 0a1.5 1.5 0 1 0-3 0M3.75 6H7.5m3 12h9.75m-9.75 0a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m-3.75 0H7.5m9-6h3.75m-3.75 0a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m-9.75 0h9.75" />
               </svg>
               <span className="text-[8px] font-display uppercase tracking-widest text-gray-500 group-hover:text-gray-300">Config</span>
            </button>

            {/* Upload Button */}
            <label className="h-full px-8 border-l border-white/5 hover:bg-white/5 cursor-pointer group flex flex-col justify-center items-center gap-1 transition-colors relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-b from-white/0 to-white/5 translate-y-full group-hover:translate-y-0 transition-transform" />
              <span className="font-display text-gray-400 text-xs font-bold tracking-widest group-hover:text-white transition-colors z-10">
                UPLOAD
              </span>
              <input 
                type="file" 
                accept="audio/*" 
                onChange={onFileUpload} 
                className="hidden" 
              />
            </label>

            {/* Big Play Button */}
            <button
              onClick={togglePlay}
              disabled={!trackName}
              className={`
                h-full px-10 border-l border-white/10 transition-all relative overflow-hidden group
                ${!trackName 
                  ? 'bg-gray-900 cursor-not-allowed opacity-50' 
                  : 'hover:bg-white/10 cursor-pointer'
                }
              `}
            >
                {/* Animated Background for active state */}
                {isPlaying && <div className="absolute inset-0 bg-white/5 animate-pulse" />}
                
              <span 
                className={`font-display text-sm font-bold tracking-[0.2em] transition-colors relative z-10 ${trackName ? 'text-white' : 'text-gray-600'}`}
                style={{ textShadow: (trackName && isPlaying) ? `0 0 15px ${primaryColor}` : 'none' }}
              >
                {isPlaying ? 'DISENGAGE' : 'ENGAGE'}
              </span>
              
              {/* Decorative bottom line */}
              <div className="absolute bottom-0 left-0 w-full h-0.5 scale-x-0 group-hover:scale-x-100 transition-transform duration-300" style={{ backgroundColor: primaryColor }} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ControlPanel;