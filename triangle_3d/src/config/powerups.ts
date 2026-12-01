export type EffectKind = 'coffee' | 'longHose' | 'pressure' | 'wetFloor';
export type PowerupKind = EffectKind | 'shield' | 'foamBomb';

const kinds: readonly PowerupKind[] = [
	'coffee',
	'longHose',
	'pressure',
	'wetFloor',
	'shield',
	'foamBomb',
];

const effectSeconds: Record<EffectKind, number> = {
	coffee: 10,
	longHose: 12,
	pressure: 10,
	wetFloor: 8,
};

export const powerups = {
	kinds,
	radius: 20,
	lifeSeconds: 14,
	blinkLastSeconds: 4,
	dropChance: 0.06,
	maxOnFloor: 3,
	firstWave: 2,
	effectSeconds,
	coffeeSpeedFactor: 1.4,
	longHoseLengthFactor: 1.5,
	pressureWidthFactor: 4,
	pressureDamageFactor: 3,
	wetFloorSpeedFactor: 0.5,
	maxShields: 2,
	foamBombRadius: 260,
	foamBombDamage: 200,
	wallInset: 110,
	pillarRoom: 40,
	placementTries: 30,
} as const;
