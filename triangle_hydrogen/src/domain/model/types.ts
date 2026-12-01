export type PlayerId = 0 | 1 | 2;

export type EnemyType = 'swarmer' | 'brute' | 'ranger';

export type GamePhase = 'lobby' | 'countdown' | 'playing' | 'paused' | 'game_over';

export type LaserStatus = 'active' | 'warning' | 'broken';

export type InputPresetId = 'universal' | 'fullsize';

export type RangerPhase = 'moving' | 'aiming' | 'cooldown';

export interface KillCounts {
  swarmer: number;
  brute: number;
  ranger: number;
}

export interface ScoreRecord {
  bestScore: number;
  bestSurvivalSeconds: number;
}
