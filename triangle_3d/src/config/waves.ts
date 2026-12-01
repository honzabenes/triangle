import type { EnemyKind } from './enemies';

export interface WavePlan {
	readonly enemies: Readonly<Partial<Record<EnemyKind, number>>>;
	readonly entrances: number;
	readonly spawnEvery: number;
	readonly trains: number;
	readonly powerup: boolean;
}

const scripted: readonly WavePlan[] = [
	{ enemies: { chaser: 4 }, entrances: 1, spawnEvery: 1.8, trains: 0, powerup: false },
	{ enemies: { chaser: 7 }, entrances: 1, spawnEvery: 1.4, trains: 0, powerup: true },
	{
		enemies: { chaser: 6, dasher: 2 },
		entrances: 2,
		spawnEvery: 1.3,
		trains: 0,
		powerup: true,
	},
	{
		enemies: { chaser: 8, dasher: 3 },
		entrances: 2,
		spawnEvery: 1.2,
		trains: 1,
		powerup: true,
	},
	{
		enemies: { chaser: 8, dasher: 3, brute: 1 },
		entrances: 3,
		spawnEvery: 1.1,
		trains: 1,
		powerup: true,
	},
];

const openingNews: readonly string[] = [
	'Homeless walk straight at you. Sweep a sanitizer stream through them.',
	'New: power-ups. Walk over one and the whole crew gets it.',
	'New: addicts. They stop, shake, then sprint along the glowing line.',
	'New: trains. When a track flashes red, get off it. Lure the others on.',
	'New: riot cops. Keep a stream on them until the bar runs out.',
];

const LATER_NEWS = 'More of everyone, from every door.';

export function newsForWave(waveNumber: number): string {
	return openingNews[waveNumber - 1] ?? LATER_NEWS;
}

export const waves = {
	firstBreakSeconds: 4,
	breakSeconds: 6,
	trainLeadInSeconds: 3,
	scripted,
	endless: {
		first: { chaser: 10, dasher: 3, brute: 1 },
		perWave: { chaser: 2, dasher: 1, brute: 0.5 },
		spawnEvery: 1,
		spawnEveryDrop: 0.06,
		minSpawnEvery: 0.4,
		trains: 1,
		secondTrainAfter: 4,
	},
} as const;
