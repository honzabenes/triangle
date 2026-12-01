import * as THREE from 'three';
import { config } from '../config';
import { palette } from '../config/palette';
import { isRunning } from '../systems/modifiers';
import type { Laser } from '../world/Laser';
import type { World } from '../world/World';
import { toWorldX, toWorldZ } from './coord';

const UP_AXIS = new THREE.Vector3(0, 1, 0);
const MAX_BUBBLES = 96;
const MAX_DASHES = 48;

export interface PlayerNozzleAnchors {
	readonly left: THREE.Vector3;
	readonly right: THREE.Vector3;
}

interface BeamPair {
	readonly core: THREE.Mesh;
	readonly glow: THREE.Mesh;
	readonly coreMat: THREE.MeshBasicMaterial;
	readonly glowMat: THREE.MeshBasicMaterial;
}

export class StreamMeshes {
	readonly group = new THREE.Group();
	private readonly beams: BeamPair[] = [];
	private readonly bubbles: THREE.InstancedMesh;
	private readonly dashes: THREE.InstancedMesh;

	// Pre-allocated scratch objects for zero hot-path GC
	private readonly startVec = new THREE.Vector3();
	private readonly endVec = new THREE.Vector3();
	private readonly midVec = new THREE.Vector3();
	private readonly dirVec = new THREE.Vector3();
	private readonly quat = new THREE.Quaternion();
	private readonly dummyMatrix = new THREE.Matrix4();
	private readonly dummyPos = new THREE.Vector3();
	private readonly dummyScale = new THREE.Vector3();
	private readonly dummyQuat = new THREE.Quaternion();
	private readonly mintColor = new THREE.Color(palette.sanitizer);
	private readonly orangeColor = new THREE.Color(palette.strainOrange);
	private readonly redColor = new THREE.Color(palette.strainRed);
	private readonly workColor = new THREE.Color();

	constructor() {
		this.group.name = 'SanitizerStreams';
		const cylGeo = new THREE.CylinderGeometry(1, 1, 1, 10, 1, true);

		for (let i = 0; i < 3; i++) {
			const coreMat = new THREE.MeshBasicMaterial({
				color: 0xffffff,
				transparent: true,
				opacity: 0.92,
			});
			const glowMat = new THREE.MeshBasicMaterial({
				color: palette.sanitizer,
				transparent: true,
				opacity: 0.42,
				blending: THREE.AdditiveBlending,
				depthWrite: false,
			});
			const core = new THREE.Mesh(cylGeo, coreMat);
			const glow = new THREE.Mesh(cylGeo, glowMat);
			this.group.add(core, glow);
			this.beams.push({ core, glow, coreMat, glowMat });
		}

		this.bubbles = new THREE.InstancedMesh(
			new THREE.SphereGeometry(1, 8, 6),
			new THREE.MeshBasicMaterial({
				color: palette.foam,
				transparent: true,
				opacity: 0.85,
			}),
			MAX_BUBBLES,
		);
		this.bubbles.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
		this.group.add(this.bubbles);

		this.dashes = new THREE.InstancedMesh(
			new THREE.CylinderGeometry(0.055, 0.055, 0.55, 8),
			new THREE.MeshBasicMaterial({ color: palette.blockedAmber }),
			MAX_DASHES,
		);
		this.dashes.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
		this.group.add(this.dashes);
	}

	sync(
		world: World,
		nozzleAnchors: PlayerNozzleAnchors | null,
		clockSeconds: number,
	): void {
		const pressureBoost = isRunning(world, 'pressure') ? 2.4 : 1.0;
		let bubbleCursor = 0;
		let dashCursor = 0;

		for (let i = 0; i < 3; i++) {
			const beam = this.beams[i];
			const laser = world.lasers[i];
			if (!beam || !laser) {
				if (beam) {
					beam.core.visible = false;
					beam.glow.visible = false;
				}
				continue;
			}

			this.resolveEndpoint(laser.fromId, laser.toId, laser.from, nozzleAnchors, this.startVec);
			this.resolveEndpoint(laser.toId, laser.fromId, laser.to, nozzleAnchors, this.endVec);

			this.dirVec.subVectors(this.endVec, this.startVec);
			const len = this.dirVec.length();
			if (len < 0.05) {
				beam.core.visible = false;
				beam.glow.visible = false;
				continue;
			}
			this.dirVec.multiplyScalar(1 / len);

			if (laser.blocked) {
				beam.core.visible = false;
				beam.glow.visible = false;
				dashCursor = this.emitBlockedDashes(len, clockSeconds, dashCursor);
				continue;
			}

			if (laser.snapped) {
				beam.core.visible = false;
				beam.glow.visible = false;
				bubbleCursor = this.emitSnappedDrips(clockSeconds, bubbleCursor);
				continue;
			}

			// Active stream (normal, strained, or overstretched grace)
			this.updateActiveBeam(beam, laser, len, pressureBoost, clockSeconds);
			bubbleCursor = this.emitRunningBubbles(len, pressureBoost, clockSeconds, bubbleCursor);
		}

		this.bubbles.count = bubbleCursor;
		this.bubbles.instanceMatrix.needsUpdate = true;
		this.dashes.count = dashCursor;
		this.dashes.instanceMatrix.needsUpdate = true;
	}

	private resolveEndpoint(
		playerId: number,
		partnerId: number,
		simPos: { x: number; y: number },
		nozzleAnchors: PlayerNozzleAnchors | null,
		out: THREE.Vector3,
	): void {
		if (playerId === 0 && nozzleAnchors) {
			out.copy(partnerId === 1 ? nozzleAnchors.left : nozzleAnchors.right);
			return;
		}
		out.set(toWorldX(simPos.x), config.world3d.streamHeight, toWorldZ(simPos.y));
	}

	private updateActiveBeam(
		beam: BeamPair,
		laser: Laser,
		len: number,
		pressureBoost: number,
		clockSeconds: number,
	): void {
		const { strainFrom, snapSeconds } = config.laser;
		let radiusScale = 1.0;
		let visible = true;

		if (laser.strain > 1) {
			this.workColor.copy(this.redColor);
			radiusScale = 0.55;
			const urgency = 10 + (laser.overstretch / snapSeconds) * 28;
			visible = Math.sin(clockSeconds * urgency) > -0.35;
		} else if (laser.strain >= strainFrom) {
			const t = (laser.strain - strainFrom) / (1 - strainFrom);
			this.workColor.copy(this.mintColor).lerp(this.orangeColor, t);
			radiusScale = 1 - t * 0.42;
		} else {
			this.workColor.copy(this.mintColor);
		}

		beam.core.visible = visible;
		beam.glow.visible = visible;
		if (!visible) return;

		this.midVec.addVectors(this.startVec, this.endVec).multiplyScalar(0.5);
		this.quat.setFromUnitVectors(UP_AXIS, this.dirVec);

		const coreR = 0.065 * radiusScale * pressureBoost;
		const glowR = 0.17 * radiusScale * pressureBoost;

		beam.core.position.copy(this.midVec);
		beam.core.quaternion.copy(this.quat);
		beam.core.scale.set(coreR, len, coreR);
		beam.coreMat.color.copy(this.workColor).lerp(this.mintColor, 0.35);

		beam.glow.position.copy(this.midVec);
		beam.glow.quaternion.copy(this.quat);
		beam.glow.scale.set(glowR, len, glowR);
		beam.glowMat.color.copy(this.workColor);
	}

	private emitRunningBubbles(
		len: number,
		pressureBoost: number,
		clockSeconds: number,
		cursor: number,
	): number {
		const count = Math.min(24, Math.max(8, Math.floor(len * 1.4)));
		for (let k = 0; k < count && cursor < MAX_BUBBLES; k++) {
			const phase = ((k / count) + clockSeconds * 1.35) % 1;
			this.dummyPos.lerpVectors(this.startVec, this.endVec, phase);
			this.dummyPos.y += Math.sin(phase * 18 + k) * 0.04;
			const r = (0.055 + (k % 3) * 0.022) * pressureBoost;
			this.dummyScale.setScalar(r);
			this.dummyMatrix.compose(this.dummyPos, this.dummyQuat, this.dummyScale);
			this.bubbles.setMatrixAt(cursor++, this.dummyMatrix);
		}
		return cursor;
	}

	private emitSnappedDrips(clockSeconds: number, cursor: number): number {
		for (let endIdx = 0; endIdx < 2; endIdx++) {
			const origin = endIdx === 0 ? this.startVec : this.endVec;
			const inwardSign = endIdx === 0 ? 1 : -1;
			for (let k = 0; k < 5 && cursor < MAX_BUBBLES; k++) {
				const fall = ((k * 0.2 + clockSeconds * 1.6) % 1);
				this.dummyPos
					.copy(origin)
					.addScaledVector(this.dirVec, inwardSign * fall * 1.4);
				this.dummyPos.y = Math.max(0.05, origin.y - fall * fall * 1.05);
				this.dummyScale.setScalar(0.055 * (1 - fall * 0.4));
				this.dummyMatrix.compose(this.dummyPos, this.dummyQuat, this.dummyScale);
				this.bubbles.setMatrixAt(cursor++, this.dummyMatrix);
			}
		}
		return cursor;
	}

	private emitBlockedDashes(
		len: number,
		clockSeconds: number,
		cursor: number,
	): number {
		this.quat.setFromUnitVectors(UP_AXIS, this.dirVec);
		const stepMeters = 1.3;
		const dashCount = Math.min(16, Math.floor(len / stepMeters));
		this.dummyScale.set(1, 1, 1);

		for (let k = 0; k < dashCount && cursor < MAX_DASHES; k++) {
			const t = ((k + (clockSeconds * 2.2) % 1) / Math.max(1, dashCount));
			if (t > 0.96) continue;
			this.dummyPos.lerpVectors(this.startVec, this.endVec, t);
			this.dummyMatrix.compose(this.dummyPos, this.quat, this.dummyScale);
			this.dashes.setMatrixAt(cursor++, this.dummyMatrix);
		}
		return cursor;
	}
}
