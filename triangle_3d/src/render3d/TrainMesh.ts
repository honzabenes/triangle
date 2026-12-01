import * as THREE from 'three';
import { config } from '../config';
import type { World } from '../world/World';
import { HALL_DEPTH_M, toWorldLen, toWorldX, toWorldZ } from './coord';

export class TrainMesh {
	readonly group = new THREE.Group();
	private readonly warningStrip: THREE.Mesh;
	private readonly warningMat: THREE.MeshBasicMaterial;
	private readonly warningTex: THREE.CanvasTexture;
	private readonly consistGroup = new THREE.Group();

	constructor() {
		this.group.name = 'TrainSystem';

		this.warningTex = createWarningArrowTexture();
		this.warningTex.wrapS = THREE.RepeatWrapping;
		this.warningTex.wrapT = THREE.RepeatWrapping;
		this.warningTex.repeat.set(1, 10);

		const laneWidthM = toWorldLen(config.train.laneHalfWidth * 2);
		const stripGeo = new THREE.PlaneGeometry(laneWidthM, HALL_DEPTH_M);
		stripGeo.rotateX(-Math.PI / 2);
		this.warningMat = new THREE.MeshBasicMaterial({
			map: this.warningTex,
			transparent: true,
			opacity: 0.75,
			blending: THREE.AdditiveBlending,
			depthWrite: false,
		});
		this.warningStrip = new THREE.Mesh(stripGeo, this.warningMat);
		this.warningStrip.position.y = 0.03;
		this.warningStrip.visible = false;
		this.group.add(this.warningStrip);

		this.buildThreeCarTrain(laneWidthM * 0.88, toWorldLen(config.train.length));
		this.consistGroup.visible = false;
		this.group.add(this.consistGroup);
	}

	sync(world: World, clockSeconds: number): void {
		const train = world.train;
		if (!train) {
			this.warningStrip.visible = false;
			this.consistGroup.visible = false;
			return;
		}

		const wx = toWorldX(train.trackX);
		this.warningStrip.position.set(wx, 0.03, HALL_DEPTH_M / 2);

		if (train.warningLeft > 0) {
			this.warningStrip.visible = true;
			this.consistGroup.visible = false;
			this.warningStrip.rotation.y = train.direction === 1 ? 0 : Math.PI;
			this.warningTex.offset.y = -clockSeconds * 3.2;
			this.warningMat.opacity = 0.45 + Math.abs(Math.sin(clockSeconds * 11)) * 0.45;
			return;
		}

		this.warningStrip.visible = true;
		this.warningMat.opacity = 0.25;
		this.consistGroup.visible = true;

		const centerSimY = train.head - (train.direction * config.train.length) / 2;
		this.consistGroup.position.set(wx, 0, toWorldZ(centerSimY));
		this.consistGroup.rotation.y = train.direction === 1 ? 0 : Math.PI;
	}

	private buildThreeCarTrain(carWidthM: number, totalLengthM: number): void {
		const gap = 0.45;
		const carLen = (totalLengthM - gap * 2) / 3;
		const carHeight = 3.65;

		const bodyMat = new THREE.MeshStandardMaterial({
			color: 0x1d4ed8,
			roughness: 0.35,
			metalness: 0.25,
		});
		const roofMat = new THREE.MeshStandardMaterial({
			color: 0xe2e8f0,
			roughness: 0.5,
		});
		const windowMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
		const headlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

		for (let i = -1; i <= 1; i++) {
			const car = new THREE.Group();
			car.position.z = i * (carLen + gap);

			const hull = new THREE.Mesh(
				new THREE.BoxGeometry(carWidthM, carHeight, carLen),
				bodyMat,
			);
			hull.position.y = carHeight / 2 + 0.25;
			car.add(hull);

			const stripe = new THREE.Mesh(
				new THREE.BoxGeometry(carWidthM + 0.05, 0.35, carLen * 0.98),
				roofMat,
			);
			stripe.position.y = 1.45;
			car.add(stripe);

			const windows = new THREE.Mesh(
				new THREE.BoxGeometry(carWidthM + 0.06, 0.72, carLen * 0.86),
				windowMat,
			);
			windows.position.y = 2.45;
			car.add(windows);

			// Front car (+Z local when direction === 1) gets bright twin headlights
			if (i === 1) {
				for (const side of [-0.9, 0.9]) {
					const lamp = new THREE.Mesh(
						new THREE.SphereGeometry(0.24, 10, 8),
						headlightMat,
					);
					lamp.position.set(side, 1.2, carLen / 2 + 0.05);
					car.add(lamp);
				}
			}
			this.consistGroup.add(car);
		}
	}
}

function createWarningArrowTexture(): THREE.CanvasTexture {
	const canvas = document.createElement('canvas');
	canvas.width = 128;
	canvas.height = 128;
	const ctx = canvas.getContext('2d');
	if (ctx) {
		ctx.fillStyle = 'rgba(220, 38, 38, 0.38)';
		ctx.fillRect(0, 0, 128, 128);
		ctx.fillStyle = '#ef4444';
		ctx.fillRect(0, 0, 12, 128);
		ctx.fillRect(116, 0, 12, 128);

		// Downward (+Z) chevron arrow
		ctx.strokeStyle = '#fef2f2';
		ctx.lineWidth = 12;
		ctx.beginPath();
		ctx.moveTo(28, 36);
		ctx.lineTo(64, 84);
		ctx.lineTo(100, 36);
		ctx.stroke();
	}
	const tex = new THREE.CanvasTexture(canvas);
	tex.colorSpace = THREE.SRGBColorSpace;
	return tex;
}
