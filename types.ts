export interface AudioData {
  frequencyData: Uint8Array;
  timeDomainData: Uint8Array;
  averageFrequency: number;
  bassAverage: number;
  midAverage: number;
  trebleAverage: number;
}

export interface Star {
  x: number;
  y: number;
  z: number;
  prevZ: number;
  size: number;
  // We remove fixed color from state to allow dynamic theming
  randomSeed: number; 
}

export enum MissionStatus {
  IDLE = 'SYSTEM IDLE',
  ANALYZING = 'CALCULATING TRAJECTORY',
  WARPING = 'WARP ENGAGED',
  ERROR = 'NAV SYSTEM FAILURE'
}

export interface MissionLog {
  destination: string;
  description: string;
  dangerLevel: string;
}

export interface VisualTheme {
  name: string;
  primaryHue: number;
  secondaryHue: number;
  bgStyle: string;
  starMode: 'mono' | 'multi' | 'spectrum';
}
