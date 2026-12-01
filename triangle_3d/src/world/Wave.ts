import type { EnemyKind } from '../config';

export type Entrance = 'top' | 'right' | 'bottom' | 'left';

export const ENTRANCES: readonly Entrance[] = ['top', 'right', 'bottom', 'left'];

export interface Wave {
	number: number;
	phase: 'break' | 'active';
	breakLeft: number;
	queue: EnemyKind[];
	spawnIn: number;
	spawnEvery: number;
	entrances: Entrance[];
	trainsIn: number[];
}
