import React, { useEffect, useState } from 'react';
import { MissionLog, MissionStatus, VisualTheme } from '../types';

interface MissionHUDProps {
  status: MissionStatus;
  missionLog: MissionLog | null;
  loading: boolean;
  theme: VisualTheme;
  hueShift: number;
}

const MissionHUD: React.FC<MissionHUDProps> = ({ status, missionLog, loading, theme, hueShift }) => {
  
  const primaryColor = `hsl(${(theme.primaryHue + hueShift) % 360}, 100%, 60%)`;
  const secondaryColor = `hsl(${(theme.secondaryHue + hueShift) % 360}, 80%, 60%)`;
  
  // Simulated Telemetry Data
  const [telemetry, setTelemetry] = useState({
    velocity: '0.00',
    hull: '100%',
    coordinates: '000.00.00'
  });

  useEffect(() => {
    const interval = setInterval(() => {
      setTelemetry({
        velocity: (Math.random() * 100 + 2000).toFixed(2),
        hull: '99.8%',
        coordinates: `${Math.floor(Math.random()*999)}.${Math.floor(Math.random()*99)}.${Math.floor(Math.random()*99)}`
      });
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="fixed inset-0 z-20 pointer-events-none p-6 flex justify-between items-start">
      
      {/* LEFT PANEL: Ship Telemetry */}
      <div className="flex flex-col gap-2 items-start animate-fadeIn">
        <div className="bg-black/60 backdrop-blur-md border-l-2 p-4 pr-8 rounded-r-sm" 
             style={{ borderColor: primaryColor, boxShadow: `0 0 20px -10px ${primaryColor}` }}>
          <h3 className="font-display text-[10px] uppercase tracking-[0.2em] mb-2 text-gray-400">
            Ship Systems
          </h3>
          
          <div className="font-mono text-xs space-y-1">
            <div className="flex gap-4">
              <span className="text-gray-500">STATUS</span>
              <span className="text-white font-bold tracking-widest">{status}</span>
            </div>
            <div className="flex gap-4">
              <span className="text-gray-500">VELOCITY</span>
              <span style={{ color: primaryColor }}>{status === MissionStatus.WARPING ? telemetry.velocity : '0.00'} km/s</span>
            </div>
            <div className="flex gap-4">
              <span className="text-gray-500">COORDS</span>
              <span className="text-gray-300">{telemetry.coordinates}</span>
            </div>
          </div>
        </div>
        
        {/* Decorative graphical element */}
        <div className="flex gap-1 mt-1 opacity-50">
             {[...Array(5)].map((_, i) => (
               <div key={i} className="h-1 w-4 bg-white/20" style={{ backgroundColor: i === 0 ? primaryColor : undefined }} />
             ))}
        </div>
      </div>

      {/* RIGHT PANEL: Mission Log / Navigation */}
      <div className="flex flex-col items-end max-w-sm text-right animate-fadeIn">
        <div className="bg-black/60 backdrop-blur-md border-r-2 p-5 pl-8 rounded-l-sm relative overflow-hidden" 
             style={{ borderColor: secondaryColor, boxShadow: `0 0 20px -10px ${secondaryColor}` }}>
          
          {loading && (
            <div className="absolute top-0 right-0 w-full h-0.5 animate-scanline" 
                 style={{ backgroundColor: secondaryColor }} />
          )}

          <h3 className="font-display text-[10px] uppercase tracking-[0.2em] mb-1 text-gray-400 flex justify-end gap-2">
             <span>Navigation Log</span>
             <span style={{ color: secondaryColor }}>● LIVE</span>
          </h3>

          {missionLog ? (
            <div className="space-y-3">
              <div>
                <h2 className="font-display text-xl font-bold uppercase leading-none mb-1" 
                    style={{ color: '#fff', textShadow: `0 0 15px ${secondaryColor}80` }}>
                  {missionLog.destination}
                </h2>
                <div className="flex justify-end">
                   <span className={`text-[10px] font-bold px-1.5 py-0.5 border ${
                      missionLog.dangerLevel.includes('Critical') || missionLog.dangerLevel.includes('Extreme')
                        ? 'border-red-500 text-red-500' 
                        : 'border-blue-500 text-blue-400'
                   }`}>
                     THREAT LEVEL: {missionLog.dangerLevel}
                   </span>
                </div>
              </div>
              
              <p className="font-mono text-xs text-gray-300 leading-relaxed opacity-80">
                {missionLog.description}
              </p>
            </div>
          ) : (
            <div className="h-20 flex items-center justify-end">
              <span className="font-mono text-xs text-gray-600 animate-pulse">
                WAITING FOR AUDIO INPUT...
              </span>
            </div>
          )}
        </div>
      </div>

    </div>
  );
};

export default MissionHUD;