import type { KeyPreset } from '../config/keyBindings';
import type { FrameInput, GameSnapshot, SimulationEvent } from '../domain/model/gameState';
import type { ScoreRecord } from '../domain/model/types';

export type SystemAction =
  | 'start_or_restart'
  | 'quick_restart'
  | 'toggle_pause'
  | 'return_to_lobby'
  | 'toggle_preset'
  | 'toggle_mute';

export interface RenderContextInfo {
  readonly preset: KeyPreset;
  readonly heldCodes: ReadonlySet<string>;
  readonly bestScore: ScoreRecord;
  readonly isMuted: boolean;
  readonly timeMs: number;
}

export interface IInputProvider {
  readFrameInput(): FrameInput;
  drainActions(): SystemAction[];
  getHeldCodes(): ReadonlySet<string>;
  getActivePreset(): KeyPreset;
  togglePreset(): KeyPreset;
  clearHeldKeys(): void;
  dispose(): void;
}

export interface IRenderer {
  render(snapshot: GameSnapshot, info: RenderContextInfo): void;
  resize(): void;
  dispose(): void;
}

export interface IScoreRepository {
  load(): ScoreRecord;
  saveIfBest(score: number, survivalSeconds: number): { record: ScoreRecord; isNewBest: boolean };
}

export interface IAudioService {
  isMuted(): boolean;
  toggleMute(): boolean;
  handleEvents(events: readonly SimulationEvent[]): void;
}
