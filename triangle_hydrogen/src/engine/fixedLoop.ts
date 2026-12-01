/** Fixed-timestep accumulator loop preventing spiral-of-death on slow frames or tab switches. */
export class FixedLoop {
  private rafId: number | null = null;
  private lastTimeMs = 0;
  private accumulator = 0;

  constructor(
    private readonly fixedDt: number,
    private readonly maxFrameDt: number,
    private readonly onStep: (dt: number) => void,
    private readonly onRender: (nowMs: number) => void,
  ) {}

  start(): void {
    if (this.rafId !== null) {
      return;
    }
    this.lastTimeMs = performance.now();
    this.accumulator = 0;
    this.rafId = requestAnimationFrame(this.frame);
  }

  stop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private readonly frame = (nowMs: number): void => {
    const rawDt = (nowMs - this.lastTimeMs) / 1000;
    this.lastTimeMs = nowMs;
    const clampedDt = Math.max(0, Math.min(this.maxFrameDt, rawDt));
    this.accumulator += clampedDt;

    while (this.accumulator >= this.fixedDt) {
      this.onStep(this.fixedDt);
      this.accumulator -= this.fixedDt;
    }

    this.onRender(nowMs);
    this.rafId = requestAnimationFrame(this.frame);
  };
}
