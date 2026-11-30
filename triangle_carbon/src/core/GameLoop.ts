import { GAME_CONFIG } from '../config/gameConfig';

export interface FrameScheduler {
  requestFrame(callback: (timestampMs: number) => void): number;
  cancelFrame(handle: number): void;
}

const defaultBrowserScheduler: FrameScheduler = {
  requestFrame: (cb) => requestAnimationFrame(cb),
  cancelFrame: (id) => cancelAnimationFrame(id),
};

export class GameLoop {
  private readonly onStep: (fixedDt: number) => void;
  private readonly onRender: () => void;
  private readonly fixedStepSec: number;
  private readonly maxFrameDeltaSec: number;
  private readonly scheduler: FrameScheduler;
  private running = false;
  private rafHandle: number | null = null;
  private lastTimestampMs: number | null = null;
  private accumulatorSec = 0;

  public constructor(
    onStep: (fixedDt: number) => void,
    onRender: () => void,
    scheduler: FrameScheduler = defaultBrowserScheduler,
    fixedStepSec: number = GAME_CONFIG.timing.fixedStepSec,
    maxFrameDeltaSec: number = GAME_CONFIG.timing.maxFrameDeltaSec,
  ) {
    this.onStep = onStep;
    this.onRender = onRender;
    this.scheduler = scheduler;
    this.fixedStepSec = fixedStepSec;
    this.maxFrameDeltaSec = maxFrameDeltaSec;
  }

  public start(): void {
    if (this.running) {
      return;
    }
    this.running = true;
    this.lastTimestampMs = null;
    this.accumulatorSec = 0;
    this.rafHandle = this.scheduler.requestFrame(this.handleFrame);
  }

  public stop(): void {
    this.running = false;
    if (this.rafHandle !== null) {
      this.scheduler.cancelFrame(this.rafHandle);
      this.rafHandle = null;
    }
    this.lastTimestampMs = null;
  }

  public resetTiming(): void {
    this.lastTimestampMs = null;
    this.accumulatorSec = 0;
  }

  private readonly handleFrame = (timestampMs: number): void => {
    if (!this.running) {
      return;
    }
    if (this.lastTimestampMs === null) {
      this.lastTimestampMs = timestampMs;
      this.onRender();
      this.rafHandle = this.scheduler.requestFrame(this.handleFrame);
      return;
    }

    const rawDeltaSec = (timestampMs - this.lastTimestampMs) / 1000;
    this.lastTimestampMs = timestampMs;
    const clampedDeltaSec = Math.min(Math.max(rawDeltaSec, 0), this.maxFrameDeltaSec);
    this.accumulatorSec += clampedDeltaSec;

    while (this.accumulatorSec >= this.fixedStepSec) {
      this.onStep(this.fixedStepSec);
      this.accumulatorSec -= this.fixedStepSec;
    }

    this.onRender();
    this.rafHandle = this.scheduler.requestFrame(this.handleFrame);
  };
}
