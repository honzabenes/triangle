import * as THREE from 'three';
import { config } from '../config';
import type { Vec2 } from '../math/vec2';

export const WORLD_SCALE = config.world3d.scale;
export const HALL_WIDTH_M = config.arena.width * WORLD_SCALE;
export const HALL_DEPTH_M = config.arena.height * WORLD_SCALE;

export function toWorldX(simX: number): number {
	return simX * WORLD_SCALE;
}

export function toWorldZ(simY: number): number {
	return simY * WORLD_SCALE;
}

export function toWorldLen(simLength: number): number {
	return simLength * WORLD_SCALE;
}

export function applyFirstPersonPose(
	camera: THREE.PerspectiveCamera,
	simPos: Vec2,
	eyeY: number,
	yaw: number,
	pitch: number,
	scratchTarget: THREE.Vector3,
): void {
	const wx = toWorldX(simPos.x);
	const wz = toWorldZ(simPos.y);
	camera.position.set(wx, eyeY, wz);

	const cosP = Math.cos(pitch);
	const dx = Math.cos(yaw) * cosP;
	const dy = Math.sin(pitch);
	const dz = Math.sin(yaw) * cosP;

	scratchTarget.set(wx + dx, eyeY + dy, wz + dz);
	camera.lookAt(scratchTarget);
}
