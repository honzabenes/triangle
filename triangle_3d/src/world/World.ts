import { config, type EffectKind, type PowerupKind } from '../config';
import { ZERO, type Vec2 } from '../math/vec2';
import type { Enemy } from './Enemy';
import type { Laser } from './Laser';
import type { Obstacle } from './Obstacle';
import type { Player } from './Player';
import type { Powerup } from './Powerup';
import type { Splash } from './Splash';
import type { Train } from './Train';
import type { Wave } from './Wave';

export interface PickupEvent {
	readonly id: number;
	readonly kind: PowerupKind;
	readonly pickerId: number;
	readonly time: number;
}

export interface World {
	readonly players: Player[];
	readonly obstacles: readonly Obstacle[];
	enemies: Enemy[];
	lasers: Laser[];
	splashes: Splash[];
	powerups: Powerup[];
	readonly effects: Record<EffectKind, number>;
	shields: number;
	shieldBreaks: number;
	lastPickup: PickupEvent | null;
	readonly wave: Wave;
	train: Train | null;
	time: number;
	kills: number;
	over: boolean;
	caught: number | null;
	caughtBy: 'enemy' | 'train' | null;
	caughtSourcePosition: Vec2 | null;
	nextEntityId: number;
}

/** Start corners: P1 bottom-left, P2 top, P3 bottom-right. */
const START_ANGLES: readonly number[] = [(5 * Math.PI) / 6, -Math.PI / 2, Math.PI / 6];

export function createWorld(obstacles: readonly Obstacle[] = []): World {
	return {
		players: createPlayers(),
		obstacles,
		enemies: [],
		lasers: [],
		splashes: [],
		powerups: [],
		effects: { coffee: 0, longHose: 0, pressure: 0, wetFloor: 0 },
		shields: 0,
		shieldBreaks: 0,
		lastPickup: null,
		wave: createFirstBreak(),
		train: null,
		time: 0,
		kills: 0,
		over: false,
		caught: null,
		caughtBy: null,
		caughtSourcePosition: null,
		nextEntityId: 1,
	};
}

export function allocateId(world: World): number {
	const id = world.nextEntityId;
	world.nextEntityId += 1;
	return id;
}

function createPlayers(): Player[] {
	const { width, height } = config.arena;
	const centerToCorner = config.player.startTriangleSide / Math.sqrt(3);

	return START_ANGLES.map((angle, id) => ({
		id,
		radius: config.player.radius,
		velocity: ZERO,
		facing: id === 0 ? -Math.PI / 3 : angle,
		walked: 0,
		position: {
			x: width / 2 + Math.cos(angle) * centerToCorner,
			y: height / 2 + Math.sin(angle) * centerToCorner,
		},
	}));
}

function createFirstBreak(): Wave {
	return {
		number: 1,
		phase: 'break',
		breakLeft: config.waves.firstBreakSeconds,
		queue: [],
		spawnIn: 0,
		spawnEvery: 0,
		entrances: [],
		trainsIn: [],
	};
}
