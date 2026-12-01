import type { GameConfig } from '../../config/gameConfig';
import { equilateralTrianglePoints } from '../math/geometry';
import { ZERO_VEC2 } from '../math/vec2';
import type {
  DeathHighlight,
  EnemyState,
  LaserEdge,
  ParticleState,
  PlayerState,
  ProjectileState,
  SpawnTelegraph,
} from './entities';
import type { EnemyType, GamePhase, KillCounts, PlayerId } from './types';

export interface FrameInput {
  readonly axes: readonly [
    { readonly dx: number; readonly dy: number },
    { readonly dx: number; readonly dy: number },
    { readonly dx: number; readonly dy: number },
  ];
}

export type SimulationEvent =
  | { readonly type: 'run_started' }
  | { readonly type: 'enemy_killed'; readonly enemyType: EnemyType }
  | { readonly type: 'projectile_fired' }
  | { readonly type: 'player_hit'; readonly playerId: PlayerId };

export interface GameState {
  phase: GamePhase;
  phaseTimer: number;
  restartGuardTimer: number;
  elapsedSurvival: number;
  score: number;
  kills: KillCounts;
  nextEntityId: number;
  spawnCooldown: number;
  players: [PlayerState, PlayerState, PlayerState];
  lasers: [LaserEdge, LaserEdge, LaserEdge];
  enemies: EnemyState[];
  projectiles: ProjectileState[];
  telegraphs: SpawnTelegraph[];
  particles: ParticleState[];
  deathHighlight: DeathHighlight | null;
}

export type GameSnapshot = Readonly<GameState>;

export function createInitialPlayers(
  config: GameConfig,
): [PlayerState, PlayerState, PlayerState] {
  const center = { x: config.arena.width / 2, y: config.arena.height / 2 };
  const [p0, p1, p2] = equilateralTrianglePoints(center, config.player.spawnCircumradius);
  const makePlayer = (id: PlayerId, position: { x: number; y: number }): PlayerState => ({
    id,
    position,
    velocity: ZERO_VEC2,
    radius: config.player.radius,
    health: {
      current: config.player.initialHp,
      max: config.player.initialHp,
      invulnerableRemaining: 0,
    },
  });

  return [makePlayer(0, p0), makePlayer(1, p1), makePlayer(2, p2)];
}

export function createInitialLasers(
  players: readonly [PlayerState, PlayerState, PlayerState],
): [LaserEdge, LaserEdge, LaserEdge] {
  const pairs: readonly [PlayerId, PlayerId][] = [
    [0, 1],
    [1, 2],
    [2, 0],
  ];
  return pairs.map(([from, to]) => ({
    from,
    to,
    start: players[from].position,
    end: players[to].position,
    length: 0,
    status: 'active',
  })) as [LaserEdge, LaserEdge, LaserEdge];
}

export function createInitialGameState(
  config: GameConfig,
  initialPhase: GamePhase = 'lobby',
): GameState {
  const players = createInitialPlayers(config);
  return {
    phase: initialPhase,
    phaseTimer: 0,
    restartGuardTimer: 0,
    elapsedSurvival: 0,
    score: 0,
    kills: { swarmer: 0, brute: 0, ranger: 0 },
    nextEntityId: 1,
    spawnCooldown: 0.4,
    players,
    lasers: createInitialLasers(players),
    enemies: [],
    projectiles: [],
    telegraphs: [],
    particles: [],
    deathHighlight: null,
  };
}
