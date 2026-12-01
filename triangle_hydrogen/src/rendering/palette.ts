import type { EnemyType, PlayerId } from '../domain/model/types';

export const PALETTE = {
  background: '#0d1117',
  gridLine: '#161b22',
  arenaBorder: '#30363d',
  triangleFill: 'rgba(56, 189, 248, 0.045)',
  laserActiveGlow: 'rgba(56, 189, 248, 0.45)',
  laserActiveCore: '#e0f2fe',
  laserWarningGlow: 'rgba(245, 158, 11, 0.5)',
  laserWarningCore: '#fef3c7',
  laserBroken: 'rgba(148, 163, 184, 0.35)',
  projectileFill: '#e879f9',
  projectileGlow: 'rgba(217, 70, 239, 0.5)',
  rangerAimLine: 'rgba(232, 121, 249, 0.55)',
  deathRing: '#f43f5e',
  textPrimary: '#f8fafc',
  textSecondary: '#94a3b8',
  panelBg: 'rgba(13, 17, 23, 0.86)',
  panelBorder: 'rgba(148, 163, 184, 0.3)',
} as const;

export const PLAYER_COLORS: Record<PlayerId, string> = {
  0: '#22d3ee', // Cyan
  1: '#f472b6', // Magenta
  2: '#a3e635', // Lime-Yellow
};

export const ENEMY_COLORS: Record<EnemyType, string> = {
  swarmer: '#ef4444',
  brute: '#f97316',
  ranger: '#a855f7',
};
