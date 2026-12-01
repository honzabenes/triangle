import type { SimulationEvent } from '../domain/model/gameState';
import type { IAudioService } from '../engine/ports';

export class WebAudioService implements IAudioService {
  private ctx: AudioContext | null = null;
  private muted = false;

  isMuted(): boolean {
    return this.muted;
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    return this.muted;
  }

  handleEvents(events: readonly SimulationEvent[]): void {
    if (this.muted) {
      return;
    }

    for (const event of events) {
      switch (event.type) {
        case 'run_started':
          this.playTone(440, 660, 0.12, 'triangle', 0.08);
          break;
        case 'enemy_killed':
          this.playTone(event.enemyType === 'brute' ? 220 : 520, 180, 0.09, 'sine', 0.07);
          break;
        case 'projectile_fired':
          this.playTone(720, 360, 0.07, 'square', 0.03);
          break;
        case 'player_hit':
          this.playTone(190, 65, 0.35, 'sawtooth', 0.12);
          break;
      }
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined' || !('AudioContext' in window)) {
      return null;
    }
    if (!this.ctx) {
      this.ctx = new AudioContext();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private playTone(
    startFreq: number,
    endFreq: number,
    durationSec: number,
    type: OscillatorType,
    volume: number,
  ): void {
    const audio = this.ensureContext();
    if (!audio) {
      return;
    }

    const now = audio.currentTime;
    const osc = audio.createOscillator();
    const gain = audio.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + durationSec);

    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);

    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(now);
    osc.stop(now + durationSec);
  }
}
