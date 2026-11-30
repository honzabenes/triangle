import { describe, expect, it } from 'vitest';
import { GAME_CONFIG } from '../src/config/gameConfig';
import { GameState } from '../src/core/GameState';
import { evaluateBeamStatus, LaserSystem } from '../src/systems/LaserSystem';

describe('LaserSystem beam states', () => {
  const maxLen = GAME_CONFIG.laser.maxLength;
  const flickerLimit = maxLen * GAME_CONFIG.laser.flickerThresholdRatio;

  it('evaluates ACTIVE, FLICKERING, and INACTIVE thresholds around L_max', () => {
    expect(evaluateBeamStatus(0, maxLen, 0.85)).toBe('ACTIVE');
    expect(evaluateBeamStatus(flickerLimit, maxLen, 0.85)).toBe('ACTIVE');
    expect(evaluateBeamStatus(flickerLimit + 0.01, maxLen, 0.85)).toBe('FLICKERING');
    expect(evaluateBeamStatus(maxLen, maxLen, 0.85)).toBe('FLICKERING');
    expect(evaluateBeamStatus(maxLen + 0.01, maxLen, 0.85)).toBe('INACTIVE');
  });

  it('updates all 3 triangle beams from player positions and marks lethality accurately', () => {
    const state = new GameState();
    const laserSystem = new LaserSystem();

    state.players[0].position = { x: 100, y: 100 };
    state.players[1].position = { x: 100 + flickerLimit - 10, y: 100 };
    state.players[2].position = { x: 100, y: 100 + maxLen - 5 };

    laserSystem.update(state.players, state.beams);

    const [b01, b12, b20] = state.beams;
    expect(b01.status).toBe('ACTIVE');
    expect(b01.isLethal()).toBe(true);

    expect(b20.status).toBe('FLICKERING');
    expect(b20.isLethal()).toBe(true);

    expect(b12.length).toBeGreaterThan(maxLen);
    expect(b12.status).toBe('INACTIVE');
    expect(b12.isLethal()).toBe(false);
  });
});
