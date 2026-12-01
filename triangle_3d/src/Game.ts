import { BotController } from './ai/botController';
import { config, type FormationMode } from './config';
import type { Random } from './math/random';
import type { Vec2 } from './math/vec2';
import { buildLasers } from './systems/buildLasers';
import { step } from './systems/step';
import { generateObstacles } from './world/generateObstacles';
import { createWorld, type World } from './world/World';

export type Phase = 'title' | 'playing' | 'paused' | 'gameOver';

export const INITIAL_PLAYER_YAW = -Math.PI / 6;

export class Game {
	private currentPhase: Phase = 'title';
	private currentWorld: World;
	private currentFormation: FormationMode = 'triangle';
	private endDelay = 0;
	readonly bots = new BotController();

	constructor(private readonly random: Random) {
		this.currentWorld = freshWorld(random);
	}

	get phase(): Phase {
		return this.currentPhase;
	}

	get world(): World {
		return this.currentWorld;
	}

	get formation(): FormationMode {
		return this.currentFormation;
	}

	/** 0..1 progress through the 1.4s death freeze-frame before Shift Over screen. */
	get deathProgress(): number {
		if (!this.currentWorld.over) return 0;
		const total = config.gameOverDelaySeconds;
		return Math.min(1, Math.max(0, 1 - this.endDelay / total));
	}

	start(): boolean {
		if (this.currentPhase !== 'title' && this.currentPhase !== 'gameOver') return false;
		this.resetRunState();
		return true;
	}

	restart(): void {
		this.resetRunState();
	}

	private resetRunState(): void {
		this.currentWorld = freshWorld(this.random);
		this.currentFormation = 'triangle';
		this.bots.reset(INITIAL_PLAYER_YAW);
		this.endDelay = 0;
		this.currentPhase = 'playing';
	}

	togglePause(): void {
		if (this.currentPhase === 'playing') this.currentPhase = 'paused';
		else if (this.currentPhase === 'paused') this.currentPhase = 'playing';
	}

	pause(): void {
		if (this.currentPhase === 'playing') this.currentPhase = 'paused';
	}

	resume(): void {
		if (this.currentPhase === 'paused') this.currentPhase = 'playing';
	}

	toggleFormation(): FormationMode {
		this.currentFormation =
			this.currentFormation === 'triangle' ? 'regroup' : 'triangle';
		return this.currentFormation;
	}

	update(playerDirection: Vec2, playerYaw: number, dt: number): void {
		if (this.currentPhase !== 'playing') return;
		if (this.currentWorld.over) {
			this.endDelay -= dt;
			if (this.endDelay <= 0) this.currentPhase = 'gameOver';
			return;
		}

		step(
			this.currentWorld,
			(world) =>
				this.bots.computeDirections(
					world,
					playerDirection,
					playerYaw,
					this.currentFormation,
					dt,
				),
			dt,
			this.random,
		);
		if (this.currentWorld.over) {
			this.endDelay = config.gameOverDelaySeconds;
		}
	}
}

function freshWorld(random: Random): World {
	const world = createWorld(generateObstacles(random));
	world.lasers = buildLasers(world.players, world.obstacles);
	return world;
}
