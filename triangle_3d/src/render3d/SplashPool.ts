import * as THREE from 'three';
import { config } from '../config';
import { palette } from '../config/palette';
import type { World } from '../world/World';
import { toWorldLen, toWorldX, toWorldZ } from './coord';

const MAX_FOAM_PUFFS = 216;
const PUFFS_PER_SPLASH = 12;

export class SplashPool {
	readonly mesh: THREE.InstancedMesh;
	private readonly dummyMatrix = new THREE.Matrix4();
	private readonly dummyPos = new THREE.Vector3();
	private readonly dummyQuat = new THREE.Quaternion();
	private readonly dummyScale = new THREE.Vector3();

	constructor() {
		this.mesh = new THREE.InstancedMesh(
			new THREE.SphereGeometry(1, 8, 6),
			new THREE.MeshBasicMaterial({
				color: palette.foam,
				transparent: true,
				opacity: 0.9,
			}),
			MAX_FOAM_PUFFS,
		);
		this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
		this.mesh.count = 0;
		this.mesh.name = 'SplashFoamPool';
	}

	sync(world: World): void {
		let cursor = 0;
		const totalDuration = config.splash.seconds;

		for (const splash of world.splashes) {
			const progress = Math.min(
				1,
				Math.max(0, (world.time - splash.startedAt) / totalDuration),
			);
			const cx = toWorldX(splash.position.x);
			const cz = toWorldZ(splash.position.y);
			const baseRadiusM = toWorldLen(splash.radius);

			for (let k = 0; k < PUFFS_PER_SPLASH && cursor < MAX_FOAM_PUFFS; k++) {
				const angle = (k / PUFFS_PER_SPLASH) * Math.PI * 2 + splash.id * 0.7;
				const spread = baseRadiusM * (0.4 + progress * 2.8) * (0.7 + (k % 3) * 0.22);
				const arcY =
					0.25 +
					Math.sin(progress * Math.PI) * (0.9 + (k % 4) * 0.35) * (1 - progress * 0.3);
				const puffRadius =
					Math.max(0.02, (0.2 + baseRadiusM * 0.25) * (1 - progress * 0.85));

				this.dummyPos.set(
					cx + Math.cos(angle) * spread,
					arcY,
					cz + Math.sin(angle) * spread,
				);
				this.dummyScale.setScalar(puffRadius);
				this.dummyMatrix.compose(this.dummyPos, this.dummyQuat, this.dummyScale);
				this.mesh.setMatrixAt(cursor++, this.dummyMatrix);
			}
		}

		this.mesh.count = cursor;
		this.mesh.instanceMatrix.needsUpdate = true;
	}
}
