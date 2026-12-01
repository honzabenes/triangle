import type { GameConfig } from '../../config/gameConfig';
import { createBehaviorRegistry } from '../enemies/behaviorRegistry';
import { createInitialGameState } from '../model/gameState';
import type { FrameInput, GameSnapshot, GameState, SimulationEvent } from '../model/gameState';
import type { EnemyType } from '../model/types';
import type { IEnemyBehavior } from '../ports/enemyBehavior';
import type { IRandom } from '../ports/random';
import { resolveCollisions } from './collisionSystem';
import { updateEnemiesAndProjectiles, updateParticles } from './enemySystem';
import { updateLasers } from './laserSystem';
import { updatePlayersMovement } from './movementSystem';
import { updateSpawning } from './spawnDirector';

export class Simulation {
  private state: GameState;
  private readonly behaviors: ReadonlyMap<EnemyType, IEnemyBehavior>;

  constructor(
    private readonly config: GameConfig,
    private readonly random: IRandom,
    behaviors?: ReadonlyMap<EnemyType, IEnemyBehavior>,
  ) {
    this.behaviors = behaviors ?? createBehaviorRegistry();
    this.state = createInitialGameState(config, 'lobby');
    updateLasers(this.state.lasers, this.state.players, this.config.laser);
  }

  getSnapshot(): GameSnapshot {
    return this.state;
  }

  startNewRun(): SimulationEvent[] {
    this.state = createInitialGameState(this.config, 'countdown');
    this.state.phaseTimer = this.config.flow.countdownDuration;
    updateLasers(this.state.lasers, this.state.players, this.config.laser);
    return [{ type: 'run_started' }];
  }

  returnToLobby(): void {
    this.state = createInitialGameState(this.config, 'lobby');
    updateLasers(this.state.lasers, this.state.players, this.config.laser);
  }

  togglePause(): void {
    if (this.state.phase === 'playing') {
      this.state.phase = 'paused';
    } else if (this.state.phase === 'paused') {
      this.state.phase = 'playing';
    }
  }

  pauseIfPlaying(): void {
    if (this.state.phase === 'playing') {
      this.state.phase = 'paused';
    }
  }

  canRestartFromGameOver(): boolean {
    return this.state.phase === 'game_over' && this.state.restartGuardTimer <= 0;
  }

  tick(dt: number, input: FrameInput): SimulationEvent[] {
    const events: SimulationEvent[] = [];
    updateParticles(this.state, dt);

    switch (this.state.phase) {
      case 'lobby':
      case 'paused':
        return events;

      case 'countdown':
        updatePlayersMovement(this.state.players, input, dt, this.config);
        updateLasers(this.state.lasers, this.state.players, this.config.laser);
        this.state.phaseTimer -= dt;
        if (this.state.phaseTimer <= 0) {
          this.state.phase = 'playing';
          this.state.phaseTimer = 0;
        }
        return events;

      case 'playing':
        this.state.elapsedSurvival += dt;
        this.state.score += this.config.survivalPointsPerSec * dt;
        updatePlayersMovement(this.state.players, input, dt, this.config);
        updateLasers(this.state.lasers, this.state.players, this.config.laser);
        updateSpawning(this.state, dt, this.config, this.random);
        updateEnemiesAndProjectiles(this.state, dt, this.config, this.behaviors, events);
        resolveCollisions(this.state, dt, this.config, this.random, events);
        return events;

      case 'game_over':
        this.state.phaseTimer = Math.max(0, this.state.phaseTimer - dt);
        this.state.restartGuardTimer = Math.max(0, this.state.restartGuardTimer - dt);
        return events;
    }
  }
}
