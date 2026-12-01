import { config } from '../config';
import type { Phase } from '../Game';
import type { World } from '../world/World';

export class SoundEngine {
	private ctx: AudioContext | null = null;
	private strainOsc: OscillatorNode | null = null;
	private strainGain: GainNode | null = null;
	private muted = false;

	private prevKills = 0;
	private prevPickupId = 0;
	private prevShieldBreaks = 0;
	private prevSnapped: boolean[] = [false, false, false];
	private prevTrainId = 0;
	private prevTrainMoving = false;
	private prevWavePhase: 'break' | 'active' = 'break';
	private prevOver = false;
	private seenDasherWinds = new Set<number>();

	get isMuted(): boolean {
		return this.muted;
	}

	unlock(): void {
		if (this.ctx) {
			if (this.ctx.state === 'suspended') {
				void this.ctx.resume();
			}
			return;
		}
		try {
			const AudioCtor =
				window.AudioContext ??
				(window as unknown as { webkitAudioContext?: typeof AudioContext })
					.webkitAudioContext;
			if (!AudioCtor) return;
			this.ctx = new AudioCtor();

			this.strainOsc = this.ctx.createOscillator();
			this.strainGain = this.ctx.createGain();
			this.strainOsc.type = 'triangle';
			this.strainOsc.frequency.value = 110;
			this.strainGain.gain.value = 0;
			this.strainOsc.connect(this.strainGain);
			this.strainGain.connect(this.ctx.destination);
			this.strainOsc.start();
		} catch {
			this.ctx = null;
		}
	}

	toggleMute(): boolean {
		this.muted = !this.muted;
		if (this.muted && this.strainGain && this.ctx) {
			this.strainGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.03);
		}
		return this.muted;
	}

	resetTracking(world: World): void {
		this.prevKills = world.kills;
		this.prevPickupId = world.lastPickup?.id ?? 0;
		this.prevShieldBreaks = world.shieldBreaks;
		this.prevSnapped = world.lasers.map((l) => l.snapped);
		this.prevTrainId = world.train?.id ?? 0;
		this.prevTrainMoving = false;
		this.prevWavePhase = world.wave.phase;
		this.prevOver = world.over;
		this.seenDasherWinds.clear();
	}

	playFormationPing(isRegroup: boolean): void {
		if (isRegroup) {
			this.tone(520, 680, 0.09, 'sine', 0.08);
		} else {
			this.tone(680, 480, 0.09, 'sine', 0.08);
		}
	}

	sync(world: World, phase: Phase): void {
		if (!this.ctx || this.muted || phase !== 'playing') {
			if (this.strainGain && this.ctx) {
				this.strainGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.04);
			}
			return;
		}

		this.updateStrainHum(world);

		if (world.kills > this.prevKills) {
			const gained = Math.min(4, world.kills - this.prevKills);
			this.prevKills = world.kills;
			this.playBubbleWash(gained);
		}

		if (world.lastPickup && world.lastPickup.id !== this.prevPickupId) {
			this.prevPickupId = world.lastPickup.id;
			this.tone(440, 880, 0.16, 'triangle', 0.11);
		}

		if (world.shieldBreaks > this.prevShieldBreaks) {
			this.prevShieldBreaks = world.shieldBreaks;
			this.tone(620, 220, 0.22, 'sine', 0.15);
		}

		for (let i = 0; i < world.lasers.length; i++) {
			const snappedNow = world.lasers[i]?.snapped ?? false;
			if (snappedNow && !this.prevSnapped[i]) {
				this.tone(360, 95, 0.18, 'sawtooth', 0.12);
			}
			this.prevSnapped[i] = snappedNow;
		}

		// Dasher wind-up alert
		for (const enemy of world.enemies) {
			if (enemy.aim && !this.seenDasherWinds.has(enemy.id)) {
				this.seenDasherWinds.add(enemy.id);
				this.tone(320, 740, 0.25, 'square', 0.05);
			} else if (!enemy.aim) {
				this.seenDasherWinds.delete(enemy.id);
			}
		}

		// Train chime and transit whoosh
		const train = world.train;
		if (train && train.id !== this.prevTrainId) {
			this.prevTrainId = train.id;
			this.prevTrainMoving = false;
			this.playStationChime(true);
		}
		if (train && train.warningLeft <= 0 && !this.prevTrainMoving) {
			this.prevTrainMoving = true;
			this.tone(130, 68, 0.48, 'sawtooth', 0.14);
		}

		// Wave start chime
		if (world.wave.phase === 'active' && this.prevWavePhase === 'break') {
			this.playStationChime(false);
		}
		this.prevWavePhase = world.wave.phase;

		// Shift over chord
		if (world.over && !this.prevOver) {
			this.tone(240, 92, 0.55, 'sawtooth', 0.16);
		}
		this.prevOver = world.over;
	}

	private updateStrainHum(world: World): void {
		if (!this.ctx || !this.strainOsc || !this.strainGain) return;
		if (world.over) {
			this.strainGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.03);
			return;
		}

		let maxStrain = 0;
		for (const laser of world.lasers) {
			if (laser.active && laser.strain > maxStrain) maxStrain = laser.strain;
		}

		if (maxStrain < config.laser.strainFrom) {
			this.strainGain.gain.setTargetAtTime(0.008, this.ctx.currentTime, 0.06);
			this.strainOsc.frequency.setTargetAtTime(115, this.ctx.currentTime, 0.06);
			return;
		}

		const danger = Math.min(1.5, (maxStrain - config.laser.strainFrom) / 0.3);
		this.strainGain.gain.setTargetAtTime(0.02 + danger * 0.045, this.ctx.currentTime, 0.04);
		this.strainOsc.frequency.setTargetAtTime(140 + danger * 190, this.ctx.currentTime, 0.04);
	}

	private playBubbleWash(count: number): void {
		const base = 360 + count * 55;
		this.tone(base, base * 1.65, 0.11, 'sine', 0.1);
	}

	private playStationChime(urgent: boolean): void {
		if (!this.ctx) return;
		if (urgent) {
			this.tone(587, 587, 0.14, 'triangle', 0.12);
			setTimeout(() => this.tone(440, 440, 0.22, 'triangle', 0.12), 140);
		} else {
			this.tone(392, 523, 0.18, 'triangle', 0.08);
		}
	}

	private tone(
		freqStart: number,
		freqEnd: number,
		duration: number,
		type: OscillatorType,
		volume: number,
	): void {
		if (!this.ctx || this.muted) return;
		const now = this.ctx.currentTime;
		const osc = this.ctx.createOscillator();
		const gain = this.ctx.createGain();
		osc.type = type;
		osc.frequency.setValueAtTime(freqStart, now);
		osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);

		gain.gain.setValueAtTime(volume, now);
		gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

		osc.connect(gain);
		gain.connect(this.ctx.destination);
		osc.start(now);
		osc.stop(now + duration + 0.02);
	}
}
