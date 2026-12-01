import type { Vec2 } from '../math/vec2';
import type { EnemyType, LaserStatus, PlayerId, RangerPhase } from './types';

export interface HealthComponent {
  current: number;
  max: number;
  invulnerableRemaining: number;
}

export interface PlayerState {
  readonly id: PlayerId;
  position: Vec2;
  velocity: Vec2;
  readonly radius: number;
  readonly health: HealthComponent;
}

export interface LaserEdge {
  readonly from: PlayerId;
  readonly to: PlayerId;
  start: Vec2;
  end: Vec2;
  length: number;
  status: LaserStatus;
}

export interface EnemyState {
  readonly id: number;
  readonly type: EnemyType;
  position: Vec2;
  velocity: Vec2;
  heading: number;
  readonly radius: number;
  hp: number;
  readonly maxHp: number;
  burningThisTick: boolean;
  rangerPhase: RangerPhase;
  phaseTimer: number;
  aimTarget: Vec2 | null;
}

export interface ProjectileState {
  readonly id: number;
  position: Vec2;
  velocity: Vec2;
  readonly radius: number;
  remainingLife: number;
}

export interface SpawnTelegraph {
  readonly id: number;
  readonly type: EnemyType;
  readonly borderPoint: Vec2;
  readonly spawnPoint: Vec2;
  remainingTime: number;
  readonly totalTime: number;
}

export interface ParticleState {
  position: Vec2;
  velocity: Vec2;
  readonly color: string;
  readonly radius: number;
  remainingLife: number;
  readonly maxLife: number;
}

export interface DeathHighlight {
  readonly playerId: PlayerId;
  readonly playerPosition: Vec2;
  readonly hazardPosition: Vec2;
  readonly hazardRadius: number;
}
