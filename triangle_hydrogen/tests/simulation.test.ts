import { describe, expect, it } from 'vitest';
import { DEFAULT_GAME_CONFIG } from '../src/config/gameConfig';
import { distance } from '../src/domain/math/vec2';
import type { FrameInput } from '../src/domain/model/gameState';
import type { IRandom } from '../src/domain/ports/random';
import { Simulation } from '../src/domain/systems/simulation';

const IDLE_INPUT: FrameInput = {
  axes: [
    { dx: 0, dy: 0 },
    { dx: 0, dy: 0 },
    { dx: 0, dy: 0 },
  ],
};

const fixedRandom: IRandom = {
  next: () => 0.25,
  range: (min, max) => min + 0.25 * (max - min),
  int: (min, maxExclusive) => Math.floor(min + 0.25 * (maxExclusive - min)),
};

describe('Simulation lifecycle & movement', () => {
  it('transitions cleanly through lobby -> countdown -> playing -> paused', () => {
    const sim = new Simulation(DEFAULT_GAME_CONFIG, fixedRandom);
    expect(sim.getSnapshot().phase).toBe('lobby');

    sim.startNewRun();
    expect(sim.getSnapshot().phase).toBe('countdown');

    sim.tick(DEFAULT_GAME_CONFIG.flow.countdownDuration, IDLE_INPUT);
    expect(sim.getSnapshot().phase).toBe('playing');

    sim.togglePause();
    expect(sim.getSnapshot().phase).toBe('paused');

    sim.togglePause();
    expect(sim.getSnapshot().phase).toBe('playing');
  });

  it('moves players at equal speed diagonally and cardinally', () => {
    const sim = new Simulation(DEFAULT_GAME_CONFIG, fixedRandom);
    sim.startNewRun();

    const startP0 = { ...sim.getSnapshot().players[0].position };
    const startP1 = { ...sim.getSnapshot().players[1].position };

    const dt = 0.25;
    sim.tick(dt, {
      axes: [
        { dx: 1, dy: 0 },
        { dx: 1, dy: 1 },
        { dx: 0, dy: 0 },
      ],
    });

    const movedP0 = distance(startP0, sim.getSnapshot().players[0].position);
    const movedP1 = distance(startP1, sim.getSnapshot().players[1].position);
    const expectedDist = DEFAULT_GAME_CONFIG.player.speed * dt;

    expect(movedP0).toBeCloseTo(expectedDist, 4);
    expect(movedP1).toBeCloseTo(expectedDist, 4);
  });
});
