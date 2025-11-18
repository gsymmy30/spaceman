import React, { useState, useRef, useEffect } from 'react';
import VisualizerCanvas from './components/VisualizerCanvas';
import ControlPanel from './components/ControlPanel';
import MissionHUD from './components/MissionHUD';
import { generateMissionLog } from './services/geminiService';
import { MissionLog, MissionStatus, VisualTheme } from './types';

// Styles for custom animations
const style = document.createElement('style');
style.innerHTML = `
  @keyframes scanline {
    0% { top: 0%; opacity: 0; }
    10% { opacity: 1; }
    90% { opacity: 1; }
    100% { top: 100%; opacity: 0; }
  }
  .animate-scanline {
    animation: scanline 2s linear infinite;
  }
  .text-shadow-glow {
    text-shadow: 0 0 10px var(--theme-primary);
  }
  .animate-fadeIn {
    animation: fadeIn 0.5s ease-out forwards;
  }
  @keyframes fadeIn {
    from { opacity: 0; transform: translateY(5px); }
    to { opacity: 1; transform: translateY(0); }
  }
`;
document.head.appendChild(style);

const THEMES: VisualTheme[] = [
  { name: 'Cyberpunk City', primaryHue: 320, secondaryHue: 190, bgStyle: '#050005', starMode: 'multi' },
  { name: 'Nebula Cruise', primaryHue: 260, secondaryHue: 220, bgStyle: '#02020a', starMode: 'spectrum' },
  { name: 'Galactic Core', primaryHue: 40, secondaryHue: 15, bgStyle: '#0a0200', starMode: 'mono' },
  { name: 'Void Drifter', primaryHue: 150, secondaryHue: 120, bgStyle: '#000500', starMode: 'mono' },
];

const App: React.FC = () => {
  // Audio State
  const [isPlaying, setIsPlaying] = useState(false);
  const [trackName, setTrackName] = useState('');
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const activeUrlRef = useRef<string | null>(null);

  // Mission/AI State
  const [status, setStatus] = useState<MissionStatus>(MissionStatus.IDLE);
  const [missionLog, setMissionLog] = useState<MissionLog | null>(null);
  const [isLoadingLog, setIsLoadingLog] = useState(false);

  // Visuals State
  const [currentTheme, setCurrentTheme] = useState<VisualTheme>(THEMES[3]); // Default to Void Drifter
  const [hueShift, setHueShift] = useState(0);

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Initialize audio element if it doesn't exist, or reuse existing
    if (!audioRef.current) {
      audioRef.current = new Audio();
    } else {
      audioRef.current.pause();
      setIsPlaying(false);
    }

    // Revoke previous URL to prevent memory leaks
    if (activeUrlRef.current) {
      URL.revokeObjectURL(activeUrlRef.current);
    }

    // Set track info
    const name = file.name.replace(/\.[^/.]+$/, "");
    setTrackName(name);
    setStatus(MissionStatus.ANALYZING);
    setIsLoadingLog(true);

    // Set Audio Source
    const url = URL.createObjectURL(file);
    activeUrlRef.current = url;
    audioRef.current.src = url;
    audioRef.current.load();
    
    // AI Generation for "Mission"
    try {
      const log = await generateMissionLog(name);
      setMissionLog(log);
      setStatus(MissionStatus.IDLE); // Ready to warp
    } catch (e) {
      console.error(e);
      setStatus(MissionStatus.ERROR);
    } finally {
      setIsLoadingLog(false);
    }
  };

  const initAudioContext = () => {
    if (!audioContextRef.current) {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      audioContextRef.current = new AudioContextClass();
      analyserRef.current = audioContextRef.current.createAnalyser();
      // Increased FFT size for better bass resolution (kick drum detection)
      analyserRef.current.fftSize = 1024; 

      if (audioRef.current) {
        const source = audioContextRef.current.createMediaElementSource(audioRef.current);
        source.connect(analyserRef.current);
        analyserRef.current.connect(audioContextRef.current.destination);
        
        // Handle song end
        audioRef.current.onended = () => {
            setIsPlaying(false);
            setStatus(MissionStatus.IDLE);
        };
      }
    } else if (audioContextRef.current.state === 'suspended') {
      audioContextRef.current.resume();
    }
  };

  const togglePlay = () => {
    if (!audioRef.current) return;

    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
      setStatus(MissionStatus.IDLE);
    } else {
      initAudioContext();
      audioRef.current.play()
        .then(() => {
            setIsPlaying(true);
            setStatus(MissionStatus.WARPING);
        })
        .catch(err => console.error("Playback failed", err));
    }
  };

  // Update CSS variable for glow effects
  useEffect(() => {
    const primaryColor = `hsl(${(currentTheme.primaryHue + hueShift) % 360}, 100%, 50%)`;
    document.documentElement.style.setProperty('--theme-primary', primaryColor);
  }, [currentTheme, hueShift]);

  return (
    <div className="relative w-full h-screen bg-black text-white overflow-hidden selection:bg-cyan-500/30">
      {/* Background Visualizer */}
      <VisualizerCanvas 
        audioContext={audioContextRef.current}
        analyser={analyserRef.current}
        isPlaying={isPlaying}
        theme={currentTheme}
        hueShift={hueShift}
      />

      {/* HUD Layer */}
      <MissionHUD 
        status={status} 
        missionLog={missionLog} 
        loading={isLoadingLog}
        theme={currentTheme}
        hueShift={hueShift}
      />

      {/* Decorative Vignette */}
      <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(circle_at_center,transparent_0%,rgba(0,0,0,0.8)_100%)] z-10" />
      
      {/* Grid Overlay (Scanlines) */}
      <div className="absolute inset-0 pointer-events-none z-10 opacity-10" 
           style={{ backgroundImage: 'linear-gradient(rgba(18, 16, 16, 0) 50%, rgba(0, 0, 0, 0.25) 50%), linear-gradient(90deg, rgba(255, 0, 0, 0.06), rgba(0, 255, 0, 0.02), rgba(0, 0, 255, 0.06))', backgroundSize: '100% 2px, 3px 100%' }} 
      />

      {/* Controls */}
      <ControlPanel 
        onFileUpload={handleFileUpload}
        togglePlay={togglePlay}
        isPlaying={isPlaying}
        trackName={trackName}
        themes={THEMES}
        currentTheme={currentTheme}
        onSetTheme={setCurrentTheme}
        hueShift={hueShift}
        onSetHueShift={setHueShift}
      />
    </div>
  );
};

export default App;