import type { GameConfig } from '../config/gameConfig';
import type { SimulationEvent } from '../domain/model/gameState';
import type { ScoreRecord } from '../domain/model/types';
import type { Simulation } from '../domain/systems/simulation';
import { FixedLoop } from './fixedLoop';
import type {
  IAudioService,
  IInputProvider,
  IRenderer,
  IScoreRepository,
  SystemAction,
} from './ports';

export class GameController {
  private readonly loop: FixedLoop;
  private bestScore: ScoreRecord;
  private scoreSavedForRun = false;

  constructor(
    private readonly simulation: Simulation,
    private readonly input: IInputProvider,
    private readonly renderer: IRenderer,
    private readonly scores: IScoreRepository,
    private readonly audio: IAudioService,
    config: GameConfig,
  ) {
    this.bestScore = this.scores.load();
    this.loop = new FixedLoop(
      config.flow.fixedDt,
      config.flow.maxFrameDt,
      (dt) => this.step(dt),
      (nowMs) => this.render(nowMs),
    );
  }

  start(): void {
    this.renderer.resize();
    this.loop.start();
  }

  stop(): void {
    this.loop.stop();
    this.input.dispose();
    this.renderer.dispose();
  }

  handleFocusLost(): void {
    this.input.clearHeldKeys();
    this.simulation.pauseIfPlaying();
  }

  private step(dt: number): void {
    for (const action of this.input.drainActions()) {
      this.handleAction(action);
    }

    const frameInput = this.input.readFrameInput();
    const events = this.simulation.tick(dt, frameInput);
    this.processEvents(events);
  }

  private render(timeMs: number): void {
    this.renderer.render(this.simulation.getSnapshot(), {
      preset: this.input.getActivePreset(),
      heldCodes: this.input.getHeldCodes(),
      bestScore: this.bestScore,
      isMuted: this.audio.isMuted(),
      timeMs,
    });
  }

  private handleAction(action: SystemAction): void {
    const phase = this.simulation.getSnapshot().phase;

    switch (action) {
      case 'start_or_restart':
        if (phase === 'lobby' || this.simulation.canRestartFromGameOver()) {
          this.scoreSavedForRun = false;
          const events = this.simulation.startNewRun();
          this.processEvents(events);
        }
        break;
      case 'quick_restart':
        if (phase === 'paused' || this.simulation.canRestartFromGameOver()) {
          this.scoreSavedForRun = false;
          const events = this.simulation.startNewRun();
          this.processEvents(events);
        }
        break;
      case 'toggle_pause':
        this.simulation.togglePause();
        break;
      case 'return_to_lobby':
        if (phase === 'paused' || phase === 'game_over') {
          this.simulation.returnToLobby();
        }
        break;
      case 'toggle_preset':
        if (phase === 'lobby' || phase === 'paused') {
          this.input.togglePreset();
        }
        break;
      case 'toggle_mute':
        this.audio.toggleMute();
        break;
    }
  }

  private processEvents(events: readonly SimulationEvent[]): void {
    if (events.length === 0) {
      return;
    }
    this.audio.handleEvents(events);

    for (const event of events) {
      if (event.type === 'player_hit' && !this.scoreSavedForRun) {
        const snap = this.simulation.getSnapshot();
        const saved = this.scores.saveIfBest(Math.floor(snap.score), snap.elapsedSurvival);
        this.bestScore = saved.record;
        this.scoreSavedForRun = true;
      }
    }
  }
}
