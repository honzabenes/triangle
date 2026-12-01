import * as THREE from 'three';
import type { Obstacle } from '../world/Obstacle';
import { toWorldLen, toWorldX, toWorldZ } from './coord';

export class ObstacleMeshes {
	readonly group = new THREE.Group();
	private lastObstaclesRef: readonly Obstacle[] | null = null;
	private readonly swayingFronds: THREE.Object3D[] = [];

	private readonly shadowGeo = new THREE.CircleGeometry(1, 24);
	private readonly shadowMat = new THREE.MeshBasicMaterial({
		color: 0x120f0c,
		transparent: true,
		opacity: 0.32,
		depthWrite: false,
	});
	private readonly stoneMat = new THREE.MeshStandardMaterial({
		color: 0x8b7e74,
		roughness: 0.85,
	});
	private readonly soilMat = new THREE.MeshStandardMaterial({
		color: 0x3b281e,
		roughness: 0.95,
	});
	private readonly trunkMat = new THREE.MeshStandardMaterial({
		color: 0x6b4c35,
		roughness: 0.9,
	});
	private readonly frondMat = new THREE.MeshStandardMaterial({
		color: 0x22c55e,
		roughness: 0.65,
		side: THREE.DoubleSide,
	});
	private readonly kioskBodyMat = new THREE.MeshStandardMaterial({
		color: 0x3f2e24,
		roughness: 0.7,
	});
	private readonly kioskCounterMat = new THREE.MeshStandardMaterial({
		color: 0xfef3c7,
		emissive: 0x78350f,
		emissiveIntensity: 0.35,
		roughness: 0.4,
	});
	private readonly awningMat: THREE.MeshStandardMaterial;

	constructor() {
		this.group.name = 'Obstacles';
		this.shadowGeo.rotateX(-Math.PI / 2);
		this.awningMat = new THREE.MeshStandardMaterial({
			map: createStripedAwningTexture(),
			roughness: 0.6,
		});
	}

	sync(obstacles: readonly Obstacle[], clockSeconds: number): void {
		if (obstacles !== this.lastObstaclesRef) {
			this.rebuild(obstacles);
			this.lastObstaclesRef = obstacles;
		}
		for (let i = 0; i < this.swayingFronds.length; i++) {
			const frond = this.swayingFronds[i];
			if (frond) {
				frond.rotation.z = -0.45 + Math.sin(clockSeconds * 1.9 + i * 1.3) * 0.08;
			}
		}
	}

	private rebuild(obstacles: readonly Obstacle[]): void {
		this.group.clear();
		this.swayingFronds.length = 0;

		for (const obs of obstacles) {
			const prop = new THREE.Group();
			prop.position.set(toWorldX(obs.position.x), 0, toWorldZ(obs.position.y));
			const rM = toWorldLen(obs.radius);

			const shadow = new THREE.Mesh(this.shadowGeo, this.shadowMat);
			shadow.scale.setScalar(rM * 1.12);
			shadow.position.y = 0.015;
			prop.add(shadow);

			if (obs.radius < 38) {
				this.buildRecyclingBins(prop, rM);
			} else if (obs.radius < 52) {
				this.buildPalmPlanter(prop, rM);
			} else {
				this.buildCoffeeKiosk(prop, rM);
			}
			this.group.add(prop);
		}
	}

	private buildRecyclingBins(parent: THREE.Group, rM: number): void {
		const post = new THREE.Mesh(
			new THREE.CylinderGeometry(rM * 0.16, rM * 0.2, 1.15, 10),
			this.stoneMat,
		);
		post.position.y = 0.575;
		parent.add(post);

		const colors = [0x2563eb, 0xfacc15, 0x16a34a];
		for (let i = 0; i < 3; i++) {
			const angle = (i * Math.PI * 2) / 3;
			const binR = rM * 0.42;
			const bin = new THREE.Mesh(
				new THREE.CylinderGeometry(binR, binR * 0.88, 1.05, 12),
				new THREE.MeshStandardMaterial({
					color: colors[i] ?? 0x2563eb,
					roughness: 0.5,
				}),
			);
			bin.position.set(
				Math.cos(angle) * rM * 0.52,
				0.525,
				Math.sin(angle) * rM * 0.52,
			);
			parent.add(bin);
		}
	}

	private buildPalmPlanter(parent: THREE.Group, rM: number): void {
		const pot = new THREE.Mesh(
			new THREE.CylinderGeometry(rM, rM * 0.88, 0.96, 10),
			this.stoneMat,
		);
		pot.position.y = 0.48;
		parent.add(pot);

		const soil = new THREE.Mesh(
			new THREE.CylinderGeometry(rM * 0.9, rM * 0.9, 0.08, 10),
			this.soilMat,
		);
		soil.position.y = 0.96;
		parent.add(soil);

		const trunk = new THREE.Mesh(
			new THREE.CylinderGeometry(0.16, 0.24, 2.5, 8),
			this.trunkMat,
		);
		trunk.position.y = 2.15;
		parent.add(trunk);

		const crown = new THREE.Group();
		crown.position.y = 3.35;
		for (let i = 0; i < 7; i++) {
			const holder = new THREE.Group();
			holder.rotation.y = (i * Math.PI * 2) / 7;
			const leaf = new THREE.Mesh(
				new THREE.BoxGeometry(rM * 0.95, 0.05, 0.36),
				this.frondMat,
			);
			leaf.position.x = rM * 0.48;
			holder.add(leaf);
			holder.rotation.z = -0.45;
			crown.add(holder);
			this.swayingFronds.push(holder);
		}
		parent.add(crown);
	}

	private buildCoffeeKiosk(parent: THREE.Group, rM: number): void {
		const base = new THREE.Mesh(
			new THREE.CylinderGeometry(rM * 0.88, rM * 0.92, 1.25, 18),
			this.kioskBodyMat,
		);
		base.position.y = 0.625;
		parent.add(base);

		const windowBand = new THREE.Mesh(
			new THREE.CylinderGeometry(rM * 0.78, rM * 0.78, 1.1, 18),
			this.kioskCounterMat,
		);
		windowBand.position.y = 1.8;
		parent.add(windowBand);

		const awning = new THREE.Mesh(
			new THREE.ConeGeometry(rM * 1.06, 1.05, 20),
			this.awningMat,
		);
		awning.position.y = 2.85;
		parent.add(awning);
	}
}

function createStripedAwningTexture(): THREE.CanvasTexture {
	const canvas = document.createElement('canvas');
	canvas.width = 256;
	canvas.height = 64;
	const ctx = canvas.getContext('2d');
	if (ctx) {
		const stripes = 16;
		const sw = canvas.width / stripes;
		for (let i = 0; i < stripes; i++) {
			ctx.fillStyle = i % 2 === 0 ? '#dc2626' : '#fef2f2';
			ctx.fillRect(i * sw, 0, sw, canvas.height);
		}
	}
	const tex = new THREE.CanvasTexture(canvas);
	tex.colorSpace = THREE.SRGBColorSpace;
	return tex;
}
