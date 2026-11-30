import type { PresetId } from '../config/inputConfig';
import type { Vec2 } from '../math/Vec2';

export type GamePhase = 'MENU' | 'PLAYING' | 'PAUSED' | 'DEATH_FREEZE' | 'GAME_OVER';

export type EnemyKind = 'chaser' | 'dasher' | 'splitter';

export type EnemyShape = 'circle' | 'diamond' | 'hexagon';

export interface IPositionable {
  readonly position: Vec2;
}

export interface ICollidable extends IPositionable {
  readonly radius: number;
}

export interface AimTelegraph {
  readonly origin: Vec2;
  readonly target: Vec2;
  readonly progress: number;
}

export interface SpawnTelegraph {
  readonly position: Vec2;
  readonly kind: EnemyKind;
  readonly color: string;
  elapsed: number;
  readonly duration: number;
}

export interface KillEffect {
  readonly position: Vec2;
  readonly color: string;
  readonly baseRadius: number;
  elapsed: number;
  readonly duration: number;
}

export interface FatalHitInfo {
  readonly playerIndex: number;
  readonly playerPosition: Vec2;
  readonly enemyPosition: Vec2;
  readonly contactPoint: Vec2;
}

export interface InputSnapshot {
  readonly moveAxes: readonly [Vec2, Vec2, Vec2];
  readonly confirmJustPressed: boolean;
  readonly pauseJustPressed: boolean;
  readonly togglePresetJustPressed: boolean;
}

export interface IInputSource {
  poll(): InputSnapshot;
  getPresetId(): PresetId;
  setPresetId(id: PresetId): void;
  clearState(): void;
}

export interface IStorage {
  getHighScore(): number;
  setHighScore(score: number): void;
}
