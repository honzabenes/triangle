import { config, type EnemyKind, type WavePlan } from '../../config';
import { ENTRANCES } from '../../world/Wave';

export function planWave(number: number): WavePlan {
	const { scripted, endless } = config.waves;
	const fixed = scripted[number - 1];
	if (fixed) return fixed;

	const extra = number - scripted.length - 1;
	const count = (kind: EnemyKind) =>
		Math.floor(endless.first[kind] + endless.perWave[kind] * extra);

	return {
		enemies: {
			chaser: count('chaser'),
			dasher: count('dasher'),
			brute: count('brute'),
		},
		entrances: ENTRANCES.length,
		spawnEvery: Math.max(
			endless.minSpawnEvery,
			endless.spawnEvery - endless.spawnEveryDrop * extra,
		),
		trains: endless.trains + (extra >= endless.secondTrainAfter ? 1 : 0),
		powerup: true,
	};
}

export function enemiesOf(plan: WavePlan): EnemyKind[] {
	const kinds = Object.keys(plan.enemies) as EnemyKind[];
	return kinds.flatMap((kind) => Array<EnemyKind>(plan.enemies[kind] ?? 0).fill(kind));
}
