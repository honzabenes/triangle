import { ai, type FormationMode } from './ai';
import { dash, enemies, enemyTurnSpeed } from './enemies';
import { powerups } from './powerups';
import { newsForWave, waves } from './waves';

export type { FormationMode };
export type { BehaviorKind, DashSettings, EnemyKind, EnemyStats } from './enemies';
export type { EffectKind, PowerupKind } from './powerups';
export type { WavePlan } from './waves';
export { newsForWave };

export const config = {
	stepsPerSecond: 60,
	arena: { width: 1600, height: 900 },
	world3d: {
		/** 1 meter = 25 logical units -> 64m x 36m station hall. */
		scale: 0.04,
		hallHeight: 13,
		eyeHeight: 1.65,
		streamHeight: 1.05,
		fov: 76,
		coffeeFovBoost: 6,
		minPitchRadians: (-62 * Math.PI) / 180,
		maxPitchRadians: (68 * Math.PI) / 180,
		mouseSensitivity: 0.0022,
	},
	player: {
		radius: 14,
		speed: 260,
		acceleration: 2600,
		turnSpeed: 16,
		startTriangleSide: 300,
	},
	laser: {
		maxLength: 520,
		halfWidth: 3,
		damagePerSecond: 120,
		strainFrom: 0.7,
		snapSeconds: 1,
		snapLengthFactor: 1.4,
		recoverRate: 2,
	},
	obstacles: {
		count: 7,
		minRadius: 28,
		maxRadius: 64,
		edgeMargin: 70,
		clearCenterRadius: 240,
		minGap: 90,
		trackMargin: 12,
		maxAttempts: 400,
	},
	train: {
		trackXs: [480, 1120] as readonly number[],
		laneHalfWidth: 46,
		warningSeconds: 2.5,
		speed: 1500,
		length: 760,
	},
	spawn: {
		margin: 40,
	},
	splash: {
		seconds: 0.6,
	},
	threatIndicatorRange: 260,
	gameOverDelaySeconds: 1.4,
	keys: {
		forward: ['KeyW', 'ArrowUp'] as readonly string[],
		backward: ['KeyS', 'ArrowDown'] as readonly string[],
		left: ['KeyA', 'ArrowLeft'] as readonly string[],
		right: ['KeyD', 'ArrowRight'] as readonly string[],
		formation: 'Space',
		start: ['Enter'] as readonly string[],
		pause: 'KeyP',
		mute: 'KeyM',
		debug: 'Backquote',
	},
	enemyTurnSpeed,
	enemies,
	dash,
	waves,
	powerups,
	ai,
} as const;
