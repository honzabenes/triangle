import * as THREE from 'three';
import type { World } from '../world/World';
import { HALL_DEPTH_M, HALL_WIDTH_M, toWorldX, toWorldZ } from './coord';

export class DeathCam {
	readonly ringMesh: THREE.Mesh;
	private readonly startPos = new THREE.Vector3();
	private readonly startLook = new THREE.Vector3();
	private readonly desiredPos = new THREE.Vector3();
	private readonly desiredLook = new THREE.Vector3();
	private readonly currentLook = new THREE.Vector3();
	private capturedStart = false;

	constructor() {
		const ringGeo = new THREE.RingGeometry(0.85, 1.35, 32);
		ringGeo.rotateX(-Math.PI / 2);
		this.ringMesh = new THREE.Mesh(
			ringGeo,
			new THREE.MeshBasicMaterial({
				color: 0xef4444,
				side: THREE.DoubleSide,
				transparent: true,
				opacity: 0.9,
			}),
		);
		this.ringMesh.position.y = 0.04;
		this.ringMesh.visible = false;
	}

	reset(): void {
		this.capturedStart = false;
		this.ringMesh.visible = false;
	}

	/** Slow cinematic orbit around the central compass mosaic for the Title screen. */
	applyTitleOrbit(camera: THREE.PerspectiveCamera, clockSeconds: number): void {
		this.ringMesh.visible = false;
		this.capturedStart = false;
		const cx = HALL_WIDTH_M / 2;
		const cz = HALL_DEPTH_M / 2;
		const angle = clockSeconds * 0.22 + 0.6;
		const radius = 14.5;

		camera.position.set(
			cx + Math.cos(angle) * radius,
			6.8,
			cz + Math.sin(angle) * radius,
		);
		this.desiredLook.set(cx, 1.1, cz);
		camera.lookAt(this.desiredLook);
	}

	/** Smoothly pulls camera into an elevated 3rd-person view of whichever janitor was caught. */
	applyDeathReveal(
		camera: THREE.PerspectiveCamera,
		world: World,
		progress: number,
		clockSeconds: number,
	): void {
		const caughtId = world.caught ?? 0;
		const victim = world.players[caughtId] ?? world.players[0];
		if (!victim) return;

		if (!this.capturedStart) {
			this.capturedStart = true;
			this.startPos.copy(camera.position);
			camera.getWorldDirection(this.startLook);
			this.startLook.multiplyScalar(6).add(camera.position);
		}

		const vx = toWorldX(victim.position.x);
		const vz = toWorldZ(victim.position.y);

		this.ringMesh.visible = true;
		this.ringMesh.position.set(vx, 0.04, vz);
		const pulse = 1 + Math.sin(clockSeconds * 16) * 0.16;
		this.ringMesh.scale.setScalar(pulse);

		// Ease-out cubic transition over the first 55% of the 1.4s freeze-frame
		const t = Math.min(1, progress / 0.55);
		const ease = 1 - Math.pow(1 - t, 3);
		const orbitAngle = progress * 0.9 + 0.8;

		this.desiredPos.set(
			THREE.MathUtils.clamp(vx + Math.cos(orbitAngle) * 7.5, 2, HALL_WIDTH_M - 2),
			6.2,
			THREE.MathUtils.clamp(vz + Math.sin(orbitAngle) * 7.5, 2, HALL_DEPTH_M - 2),
		);
		this.desiredLook.set(vx, 1.0, vz);

		camera.position.lerpVectors(this.startPos, this.desiredPos, ease);
		this.currentLook.lerpVectors(this.startLook, this.desiredLook, ease);
		camera.lookAt(this.currentLook);
	}
}
