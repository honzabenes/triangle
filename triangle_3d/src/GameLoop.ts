const MAX_FRAME_SECONDS = 0.25;
const FPS_SMOOTHING = 0.9;

export class GameLoop {
	private accumulated = 0;
	private lastTime: number | null = null;
	private smoothedFps = 60;
	private running = false;

	constructor(
		private readonly stepSeconds: number,
		private readonly update: (dt: number) => void,
		private readonly render: (dt: number, clockSeconds: number) => void,
	) {}

	get fps(): number {
		return this.smoothedFps;
	}

	start(): void {
		if (this.running) return;
		this.running = true;
		requestAnimationFrame(this.frame);
	}

	private readonly frame = (now: number): void => {
		if (!this.running) return;
		const rawElapsed = this.lastTime === null ? 0 : (now - this.lastTime) / 1000;
		this.lastTime = now;
		this.trackFps(rawElapsed);

		const elapsed = Math.min(rawElapsed, MAX_FRAME_SECONDS);
		this.accumulated += elapsed;
		while (this.accumulated >= this.stepSeconds) {
			this.update(this.stepSeconds);
			this.accumulated -= this.stepSeconds;
		}
		this.render(elapsed, now / 1000);
		requestAnimationFrame(this.frame);
	};

	private trackFps(elapsed: number): void {
		if (elapsed <= 0) return;
		const current = 1 / elapsed;
		this.smoothedFps =
			this.smoothedFps * FPS_SMOOTHING + current * (1 - FPS_SMOOTHING);
	}
}
