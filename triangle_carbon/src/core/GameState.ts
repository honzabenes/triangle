import { GAME_CONFIG } from '../config/gameConfig';
import type { PresetId } from '../config/inputConfig';
import type { Enemy } from '../entities/enemies/Enemy';
import { LaserBeam } from '../entities/LaserBeam';
import { Player } from '../entities/Player';
import type {
  FatalHitInfo,
  GamePhase,
  KillEffect,
  SpawnTelegraph,
} from './types';

export class GameState {
  public phase: GamePhase = 'MENU';
  public phaseTimer = 0;
  public presetId: PresetId = 'primary';
  public readonly players: readonly [Player, Player, Player];
  public readonly beams: readonly [LaserBeam, LaserBeam, LaserBeam];
  public enemies: Enemy[] = [];
  public spawnTelegraphs: SpawnTelegraph[] = [];
  public killEffects: KillEffect[] = [];
  public survivalTime = 0;
  public visualTime = 0;
  public kills = 0;
  public score = 0;
  public highScore: number;
  public isNewHighScore = false;
  public fatalHit: FatalHitInfo | null = null;

  public constructor(initialHighScore = 0) {
    this.highScore = initialHighScore;
    const pCfg = GAME_CONFIG.players;
    const p0 = new Player({
      index: 0,
      label: pCfg.labels[0],
      color: pCfg.colors[0],
      radius: pCfg.radius,
      speed: pCfg.speed,
      startPosition: pCfg.startPositions[0],
    });
    const p1 = new Player({
      index: 1,
      label: pCfg.labels[1],
      color: pCfg.colors[1],
      radius: pCfg.radius,
      speed: pCfg.speed,
      startPosition: pCfg.startPositions[1],
    });
    const p2 = new Player({
      index: 2,
      label: pCfg.labels[2],
      color: pCfg.colors[2],
      radius: pCfg.radius,
      speed: pCfg.speed,
      startPosition: pCfg.startPositions[2],
    });
    this.players = [p0, p1, p2];

    const lCfg = GAME_CONFIG.laser;
    this.beams = [
      new LaserBeam(lCfg.pairs[0], p0.position, p1.position, lCfg.beamWidth),
      new LaserBeam(lCfg.pairs[1], p1.position, p2.position, lCfg.beamWidth),
      new LaserBeam(lCfg.pairs[2], p2.position, p0.position, lCfg.beamWidth),
    ];
  }

  public resetForNewRun(): void {
    const starts = GAME_CONFIG.players.startPositions;
    this.players[0].reset(starts[0]);
    this.players[1].reset(starts[1]);
    this.players[2].reset(starts[2]);
    this.enemies = [];
    this.spawnTelegraphs = [];
    this.killEffects = [];
    this.survivalTime = 0;
    this.kills = 0;
    this.score = 0;
    this.isNewHighScore = false;
    this.fatalHit = null;
    this.phaseTimer = 0;
  }
}
