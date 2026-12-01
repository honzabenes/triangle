import { describe, expect, it } from 'vitest';
import { DEFAULT_GAME_CONFIG } from '../../src/config/gameConfig';
import { createInitialLasers, createInitialPlayers } from '../../src/domain/model/gameState';
import { resolveLaserStatus, updateLasers } from '../../src/domain/systems/laserSystem';

describe('laserSystem', () => {
  it('classifies edge status across active, warning, and broken thresholds', () => {
    const cfg = DEFAULT_GAME_CONFIG.laser;
    expect(resolveLaserStatus(200, cfg)).toBe('active');
    expect(resolveLaserStatus(cfg.maxLength * cfg.warningRatio, cfg)).toBe('warning');
    expect(resolveLaserStatus(cfg.maxLength, cfg)).toBe('warning');
    expect(resolveLaserStatus(cfg.maxLength + 1, cfg)).toBe('broken');
  });

  it('evaluates each triangle edge independently', () => {
    const players = createInitialPlayers(DEFAULT_GAME_CONFIG);
    players[0].position = { x: 100, y: 100 };
    players[1].position = { x: 300, y: 100 }; // length 200 -> active
    players[2].position = { x: 700, y: 100 }; // P1-P2 = 400 (warning), P2-P0 = 600 (broken)

    const lasers = createInitialLasers(players);
    updateLasers(lasers, players, DEFAULT_GAME_CONFIG.laser);

    expect(lasers[0].status).toBe('active');
    expect(lasers[1].status).toBe('warning');
    expect(lasers[2].status).toBe('broken');
  });
});
