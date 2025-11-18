import React, { useRef, useEffect, useCallback } from 'react';
import { Star, VisualTheme } from '../types';

interface VisualizerCanvasProps {
  audioContext: AudioContext | null;
  analyser: AnalyserNode | null;
  isPlaying: boolean;
  theme: VisualTheme;
  hueShift: number;
}

const VisualizerCanvas: React.FC<VisualizerCanvasProps> = ({ 
  audioContext, 
  analyser, 
  isPlaying, 
  theme, 
  hueShift 
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const requestRef = useRef<number>(0);
  const starsRef = useRef<Star[]>([]);
  const angleRef = useRef<number>(0);
  
  // Physics State Refs for smoothing
  const smoothedBassRef = useRef<number>(0);
  const smoothedSpeedRef = useRef<number>(2);
  const timeRef = useRef<number>(0);
  
  // Interaction refs
  const interactionRef = useRef({ x: 0, y: 0, isPressing: false });
  const lookAtRef = useRef({ x: 0, y: 0 });

  // Initialize stars
  const initStars = useCallback((count: number, width: number, height: number) => {
    const stars: Star[] = [];
    for (let i = 0; i < count; i++) {
      stars.push({
        x: (Math.random() - 0.5) * width * 2,
        y: (Math.random() - 0.5) * height * 2,
        z: Math.random() * width,
        prevZ: Math.random() * width,
        size: Math.random() * 2,
        randomSeed: Math.random()
      });
    }
    starsRef.current = stars;
  }, []);

  // Interaction Event Handlers
  useEffect(() => {
    const handleMove = (e: MouseEvent | TouchEvent) => {
      let clientX, clientY;
      
      if (window.TouchEvent && e instanceof TouchEvent) {
        clientX = e.touches[0].clientX;
        clientY = e.touches[0].clientY;
      } else if (e instanceof MouseEvent) {
        clientX = e.clientX;
        clientY = e.clientY;
      } else {
        return;
      }

      // Normalize to -1 to 1 based on window center
      const x = (clientX - window.innerWidth / 2) / (window.innerWidth / 2);
      const y = (clientY - window.innerHeight / 2) / (window.innerHeight / 2);
      
      interactionRef.current.x = x;
      interactionRef.current.y = y;
    };

    const handleDown = () => { interactionRef.current.isPressing = true; };
    const handleUp = () => { interactionRef.current.isPressing = false; };

    window.addEventListener('mousemove', handleMove);
    window.addEventListener('touchmove', handleMove);
    window.addEventListener('mousedown', handleDown);
    window.addEventListener('touchstart', handleDown);
    window.addEventListener('mouseup', handleUp);
    window.addEventListener('touchend', handleUp);

    return () => {
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('touchmove', handleMove);
      window.removeEventListener('mousedown', handleDown);
      window.removeEventListener('touchstart', handleDown);
      window.removeEventListener('mouseup', handleUp);
      window.removeEventListener('touchend', handleUp);
    };
  }, []);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !analyser) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    timeRef.current += 0.01;
    
    // Audio Analysis
    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    const timeArray = new Uint8Array(bufferLength);
    
    analyser.getByteFrequencyData(dataArray);
    analyser.getByteTimeDomainData(timeArray);

    // Band separation (FFT 1024)
    let bassSum = 0;
    let midSum = 0;
    let highSum = 0;

    for (let i = 0; i < bufferLength; i++) {
        if (i < 6) bassSum += dataArray[i];
        else if (i < 40) midSum += dataArray[i];
        else highSum += dataArray[i];
    }

    // Normalized values (0-1)
    const rawBass = (bassSum / 6) / 255;
    const midNorm = (midSum / 34) / 255;
    const highNorm = (highSum / (bufferLength - 40)) / 255;

    // SMOOTHING: This creates the "Liquid/Calm" feel.
    // Instead of using the raw bass value which jumps instantly, 
    // we move towards it by 5-10% per frame.
    smoothedBassRef.current += (rawBass - smoothedBassRef.current) * 0.08;
    const smoothedBass = smoothedBassRef.current;

    // "Breathing" Energy: 
    // We use the smoothed bass for general size/speed, but add a tiny bit of raw bass for subtle pop
    const energy = smoothedBass * 0.8 + rawBass * 0.2;

    // Camera/Drift Calculations
    // Gentle swaying based on time and music energy (no violent shaking)
    const swayAmount = 20 * energy;
    const swayX = Math.sin(timeRef.current * 0.5) * swayAmount;
    const swayY = Math.cos(timeRef.current * 0.3) * swayAmount;

    const targetX = -interactionRef.current.x * width * 0.5;
    const targetY = -interactionRef.current.y * height * 0.5;

    lookAtRef.current.x += (targetX - lookAtRef.current.x) * 0.05;
    lookAtRef.current.y += (targetY - lookAtRef.current.y) * 0.05;

    const centerX = width / 2 + lookAtRef.current.x + swayX;
    const centerY = height / 2 + lookAtRef.current.y + swayY;

    // Speed Logic
    // "Momentum" based speed. It accelerates slowly and decelerates slowly.
    // Max speed is reduced to feel like a fast drive, not a warp jump.
    const targetSpeed = isPlaying ? 4 + (smoothedBass * 25) : 1;
    const accelFactor = interactionRef.current.isPressing ? 0.1 : 0.03;
    smoothedSpeedRef.current += (targetSpeed - smoothedSpeedRef.current) * accelFactor;
    let speed = smoothedSpeedRef.current;
    if (interactionRef.current.isPressing) speed *= 1.5;

    // Theme Colors
    const primaryH = (theme.primaryHue + hueShift) % 360;
    const secondaryH = (theme.secondaryHue + hueShift) % 360;

    // Background - Dark & Atmospheric
    ctx.fillStyle = theme.bgStyle;
    ctx.fillRect(0, 0, width, height);
    
    // Very subtle pulse on beat, barely visible, just adds atmosphere
    if (energy > 0.3) {
        const flashOpacity = (energy - 0.3) * 0.05; // Capped at very low opacity
        ctx.fillStyle = `hsla(${primaryH}, 100%, 50%, ${flashOpacity})`;
        ctx.fillRect(0, 0, width, height);
    }

    // Fade trails - High fade means shorter trails, cleaner look
    // We vary opacity slightly with bass to make trails lengthen on drops
    const trailOpacity = isPlaying ? 0.4 - (smoothedBass * 0.15) : 0.3;
    ctx.fillStyle = `rgba(0, 0, 0, ${trailOpacity})`; 
    ctx.fillRect(0, 0, width, height);

    angleRef.current += 0.002 + (midNorm * 0.01);

    // Draw Stars
    starsRef.current.forEach((star) => {
      star.prevZ = star.z;
      star.z -= speed;

      // Reset star
      if (star.z < 1) {
        star.z = width;
        star.prevZ = width; 
        star.x = (Math.random() - 0.5) * width * 2;
        star.y = (Math.random() - 0.5) * height * 2;
      }

      const fov = width / 1.5;
      const scale = fov / star.z;
      const x2d = star.x * scale + centerX;
      const y2d = star.y * scale + centerY;
      
      // Tail logic: We calculate where the star WAS
      const scalePrev = fov / (star.prevZ + speed * 0.2); // 0.2 multiplier creates tighter, cleaner lines
      const x2dPrev = star.x * scalePrev + centerX;
      const y2dPrev = star.y * scalePrev + centerY;

      const distOpacity = Math.min(1, (width - star.z) / (width / 2));
      
      let hue = primaryH;
      let saturation = 70;
      let lightness = 70 + (energy * 20);

      if (theme.starMode === 'multi') {
        hue = star.randomSeed > 0.5 ? primaryH : secondaryH;
      } else if (theme.starMode === 'spectrum') {
        hue = (primaryH + star.randomSeed * 60 + (energy * 30)) % 360;
        saturation = 90;
      }

      ctx.strokeStyle = `hsla(${hue}, ${saturation}%, ${lightness}%, ${distOpacity})`;
      ctx.lineWidth = scale * star.size * (0.5 + energy); // Thicker on beat, but smaller base size
      
      ctx.beginPath();
      ctx.moveTo(x2dPrev, y2dPrev);
      ctx.lineTo(x2d, y2d);
      ctx.stroke();
    });

    // Central Celestial Body - "The Destination"
    // Gently breathes size instead of exploding
    const baseRadius = 60;
    const breath = smoothedBass * 30; // Max expansion ~30px
    const radius = (baseRadius + breath);
    
    const gradient = ctx.createRadialGradient(centerX, centerY, radius * 0.2, centerX, centerY, radius * 1.5);
    
    if (isPlaying) {
        gradient.addColorStop(0, `hsl(${primaryH}, 100%, 95%)`); // Bright core
        gradient.addColorStop(0.4, `hsla(${primaryH}, 80%, 50%, 0.8)`);
        gradient.addColorStop(0.7, `hsla(${secondaryH}, 60%, 20%, 0.3)`);
        gradient.addColorStop(1, 'transparent');
    } else {
        gradient.addColorStop(0, 'white');
        gradient.addColorStop(0.4, `hsla(${primaryH}, 60%, 40%, 0.5)`); 
        gradient.addColorStop(1, 'transparent');
    }

    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius * 2, 0, Math.PI * 2); // Draw larger gradient glow
    ctx.fill();

    // Circular Waveform - Fine lines, elegant
    ctx.lineWidth = 1.5 + midNorm * 2; 
    ctx.strokeStyle = `hsla(${secondaryH}, 70%, 70%, 0.6)`;
    
    ctx.beginPath();
    const waveRadiusBase = radius + 10;
    
    // Draw the waveform circle
    for (let i = 0; i < bufferLength; i++) {
      if (i % 2 !== 0) continue; 

      const angle = (Math.PI * 2 * i) / bufferLength + angleRef.current;
      const modifier = (timeArray[i] - 128) / 128.0; 
      
      // Smooth wave, less "spiky"
      const waveRadius = waveRadiusBase + (modifier * (30 + energy * 50));
      
      const x = centerX + Math.cos(angle) * waveRadius;
      const y = centerY + Math.sin(angle) * waveRadius;

      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.stroke();

    requestRef.current = requestAnimationFrame(draw);
  }, [analyser, isPlaying, theme, hueShift]);

  // Resize handler
  useEffect(() => {
    const handleResize = () => {
      if (canvasRef.current) {
        canvasRef.current.width = window.innerWidth;
        canvasRef.current.height = window.innerHeight;
        initStars(1000, window.innerWidth, window.innerHeight);
      }
    };
    window.addEventListener('resize', handleResize);
    handleResize(); 
    return () => window.removeEventListener('resize', handleResize);
  }, [initStars]);

  // Animation loop
  useEffect(() => {
    requestRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(requestRef.current);
  }, [draw]);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full z-0 block"
      style={{ cursor: 'crosshair' }}
    />
  );
};

export default VisualizerCanvas;