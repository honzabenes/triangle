import { GAME_CONFIG } from '../config/gameConfig';
import { PRESET_ORDER } from '../config/inputConfig';
import type { IRenderer } from '../rendering/IRenderer';
import { CollisionSystem } from '../systems/CollisionSystem';
import { LaserSystem } from '../systems/LaserSystem';
import { MovementSystem } from '../systems/MovementSystem';
import { SpawnSystem } from '../systems/SpawnSystem';
import { GameState } from './GameState';
import type { IInputSource, InputSnapshot, IStorage } from './types';

export interface GameEngineDeps {
  readonly input: IInputSource;
  readonly renderer: IRenderer;
  readonly storage?: IStorage;
  readonly rng?: () => number;
}

export class GameEngine {
  private readonly input: IInputSource;
  private readonly renderer: IRenderer;
  private readonly storage: IStorage | undefined;
  private readonly state: GameState;
  private readonly movementSystem = new MovementSystem();
  private readonly laserSystem = new LaserSystem();
  private readonly collisionSystem = new CollisionSystem();
  private readonly spawnSystem: SpawnSystem;

  public constructor(deps: GameEngineDeps) {
    this.input = deps.input;
    this.renderer = deps.renderer;
    this.storage = deps.storage;
    this.spawnSystem = new SpawnSystem(deps.rng);
    const savedHigh = this.storage?.getHighScore() ?? 0;
    this.state = new GameState(savedHigh);
    this.state.presetId = this.input.getPresetId();
    this.laserSystem.update(this.state.players, this.state.beams);
  }

  public getState(): Readonly<GameState> {
    return this.state;
  }

  public pauseIfPlaying(): void {
    this.input.clearState();
    if (this.state.phase === 'PLAYING') {
      this.state.phase = 'PAUSED';
    }
  }

  public restartFromGameOver(): void {
    if (this.state.phase === 'GAME_OVER' && this.state.phaseTimer <= 0) {
      this.input.clearState();
      this.startNewRun();
    }
  }

  public step(dt: number): void {
    this.state.visualTime += dt;
    const snapshot = this.input.poll();

    switch (this.state.phase) {
      case 'MENU':
        this.stepMenu(snapshot);
        break;
      case 'PLAYING':
        this.stepPlaying(dt, snapshot);
        break;
      case 'PAUSED':
        if (snapshot.pauseJustPressed || snapshot.confirmJustPressed) {
          this.state.phase = 'PLAYING';
        }
        break;
      case 'DEATH_FREEZE':
        this.state.phaseTimer -= dt;
        if (this.state.phaseTimer <= 0) {
          this.state.phase = 'GAME_OVER';
          this.state.phaseTimer = GAME_CONFIG.timing.gameOverInputLockSec;
        }
        break;
      case 'GAME_OVER':
        this.stepGameOver(dt, snapshot);
        break;
    }
  }

  public render(): void {
    this.renderer.render(this.state);
  }

  private stepMenu(snapshot: InputSnapshot): void {
    if (snapshot.togglePresetJustPressed) {
      this.cyclePreset();
    }
    if (snapshot.confirmJustPressed) {
      this.startNewRun();
    }
  }

  private stepGameOver(dt: number, snapshot: InputSnapshot): void {
    this.state.phaseTimer = Math.max(0, this.state.phaseTimer - dt);
    if (snapshot.togglePresetJustPressed) {
      this.cyclePreset();
    }
    if (this.state.phaseTimer <= 0 && snapshot.confirmJustPressed) {
      this.startNewRun();
    }
  }

  private stepPlaying(dt: number, snapshot: InputSnapshot): void {
    if (snapshot.pauseJustPressed) {
      this.state.phase = 'PAUSED';
      return;
    }

    const stepSize = GAME_CONFIG.scoring.tenthSecStep;
    const prevTenths = Math.floor(this.state.survivalTime / stepSize);
    this.state.survivalTime += dt;
    const nextTenths = Math.floor(this.state.survivalTime / stepSize);
    if (nextTenths > prevTenths) {
      this.state.score += (nextTenths - prevTenths) * GAME_CONFIG.scoring.pointsPerTenthSec;
    }

    this.movementSystem.update(dt, this.state, snapshot.moveAxes);
    this.laserSystem.update(this.state.players, this.state.beams);
    this.spawnSystem.update(dt, this.state);
    const collision = this.collisionSystem.update(this.state);

    this.state.killEffects = this.state.killEffects.filter((fx) => {
      fx.elapsed += dt;
      return fx.elapsed < fx.duration;
    });

    if (this.state.score > this.state.highScore) {
      this.state.highScore = this.state.score;
      this.state.isNewHighScore = true;
    }

    if (collision.fatalHit !== null) {
      this.state.fatalHit = collision.fatalHit;
      this.state.phase = 'DEATH_FREEZE';
      this.state.phaseTimer = GAME_CONFIG.timing.deathFreezeSec;
      if (this.state.isNewHighScore) {
        this.storage?.setHighScore(this.state.highScore);
      }
    }
  }

  private cyclePreset(): void {
    const idx = PRESET_ORDER.indexOf(this.state.presetId);
    const next = PRESET_ORDER[(idx + 1) % PRESET_ORDER.length] ?? 'primary';
    this.input.setPresetId(next);
    this.state.presetId = next;
  }

  private startNewRun(): void {
    this.state.resetForNewRun();
    this.spawnSystem.reset();
    this.laserSystem.update(this.state.players, this.state.beams);
    this.state.phase = 'PLAYING';
  }
}
