export interface Point {
  x: number;
  y: number;
}

export type BallType = 'normal' | 'hard' | 'bonus';

export interface Ball {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  angle: number;
  vAngle: number;
  text: string;
  type: BallType;
  color: string;
  health: number;
  maxHealth: number;
}

export interface Particle {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  decay: number;
  size: number;
  color: string;
  type: 'dot' | 'line' | 'text';
  text?: string;
  angle?: number;
}

export interface Shockwave {
  id: string;
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  width: number;
  life: number;
}

export interface GameStats {
  score: number;
  hits: number;
  combo: number;
  fever: number;
}

export const COLORS = {
  primary: '#ccff00',   // Acid Green
  secondary: '#bf00ff', // Electric Purple
  accent: '#00f3ff',    // Cyan
  danger: '#ff2a6d',    // Warning Red
  white: '#ffffff',
  bg: '#050505'
};

export const DEFAULT_TEXTS = ["加班", "BUG", "卡顿", "断网", "报错", "没电", "周一", "水逆", "催婚", "穷", "秃头", "焦虑", "内卷"];