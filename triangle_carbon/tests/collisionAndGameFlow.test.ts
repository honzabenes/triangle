import { describe, expect, it } from 'vitest';
import { GAME_CONFIG } from '../src/config/gameConfig';
import { GameEngine } from '../src/core/GameEngine';
import { GameState } from '../src/core/GameState';
import type { IInputSource, InputSnapshot } from '../src/core/types';
import { EnemyFactory } from '../src/entities/enemies/EnemyFactory';
import { SplitterEnemy } from '../src/entities/enemies/SplitterEnemy';
import { Vec2 } from '../src/math/Vec2';
import type { IRenderer } from '../src/rendering/IRenderer';
import { CollisionSystem } from '../src/systems/CollisionSystem';
import { LaserSystem } from '../src/systems/LaserSystem';
import { MovementSystem } from '../src/systems/MovementSystem';

describe('CollisionSystem resolution', () => {
  it('triggers immediate one-touch defeat when an enemy contacts any player', () => {
    const state = new GameState();
    const collision = new CollisionSystem();
    const p0 = state.players[0];
    state.enemies.push(
      EnemyFactory.create('chaser', { x: p0.position.x + p0.radius + 5, y: p0.position.y }),
    );

    const result = collision.update(state);
    expect(result.fatalHit).not.toBeNull();
    expect(result.fatalHit?.playerIndex).toBe(0);
  });

  it('destroys enemy on ACTIVE beam contact, increments kills/score, and ignores INACTIVE beams', () => {
    const state = new GameState();
    const laser = new LaserSystem();
    const collision = new CollisionSystem();

    state.players[0].position = { x: 200, y: 300 };
    state.players[1].position = { x: 500, y: 300 };
    state.players[2].position = { x: 950, y: 680 };
    laser.update(state.players, state.beams);

    // Enemy placed on ACTIVE beam (P0-P1) midpoint, far from players
    state.enemies.push(EnemyFactory.create('chaser', { x: 350, y: 305 }));
    const res1 = collision.update(state);

    expect(res1.fatalHit).toBeNull();
    expect(res1.killsThisStep).toBe(1);
    expect(state.kills).toBe(1);
    expect(state.score).toBe(GAME_CONFIG.enemies.chaser.scoreValue);
    expect(state.enemies.length).toBe(0);
    expect(state.killEffects.length).toBe(1);

    // Enemy placed on INACTIVE beam (P0-P2) midpoint should survive
    expect(state.beams[2].status).toBe('INACTIVE');
    const midInactive = {
      x: (state.players[0].position.x + state.players[2].position.x) * 0.5,
      y: (state.players[0].position.y + state.players[2].position.y) * 0.5,
    };
    state.enemies.push(EnemyFactory.create('chaser', midInactive));
    const res2 = collision.update(state);
    expect(res2.killsThisStep).toBe(0);
    expect(state.enemies.length).toBe(1);
  });

  it('splits SplitterEnemy into 2 perpendicular mini-chasers with 0.15s laser immunity', () => {
    const state = new GameState();
    const laser = new LaserSystem();
    const collision = new CollisionSystem();
    const movement = new MovementSystem();

    state.players[0].position = { x: 300, y: 360 };
    state.players[1].position = { x: 600, y: 360 };
    state.players[2].position = { x: 450, y: 150 };
    laser.update(state.players, state.beams);

    const splitter = new SplitterEnemy({ x: 450, y: 360 });
    state.enemies.push(splitter);

    const splitResult = collision.update(state);
    expect(splitResult.killsThisStep).toBe(1);
    expect(state.score).toBe(GAME_CONFIG.enemies.splitter.scoreValue);
    expect(state.enemies.length).toBe(2);

    const [childA, childB] = state.enemies;
    expect(childA?.isLaserVulnerable()).toBe(false);
    expect(childB?.isLaserVulnerable()).toBe(false);
    // Horizontal beam (y=360) should offset children vertically in opposite directions
    expect((childA?.position.y ?? 360) - 360).toBe(-(childB?.position.y ?? 360) + 360);

    // Immediate next collision tick must NOT delete the newly spawned mini-chasers
    const nextTick = collision.update(state);
    expect(nextTick.killsThisStep).toBe(0);
    expect(state.enemies.length).toBe(2);

    // After 0.15s grace period expires, mini-chasers become vulnerable to lasers
    const zeroAxes: readonly [Vec2, Vec2, Vec2] = [Vec2.zero(), Vec2.zero(), Vec2.zero()];
    movement.update(GAME_CONFIG.enemies.miniChaser.gracePeriodSec + 0.02, state, zeroAxes);
    expect(state.enemies[0]?.isLaserVulnerable()).toBe(true);
  });
});

describe('GameEngine flow, death freeze, input lock, and high-score storage', () => {
  it('transitions MENU -> PLAYING -> DEATH_FREEZE -> GAME_OVER and enforces 0.4s restart lock', () => {
    let queued: InputSnapshot = {
      moveAxes: [Vec2.zero(), Vec2.zero(), Vec2.zero()],
      confirmJustPressed: false,
      pauseJustPressed: false,
      togglePresetJustPressed: true,
    };
    let preset: 'primary' | 'fullsize' = 'primary';
    let persistedScore = 0;

    const input: IInputSource = {
      poll: () => {
        const current = queued;
        queued = {
          moveAxes: [Vec2.zero(), Vec2.zero(), Vec2.zero()],
          confirmJustPressed: false,
          pauseJustPressed: false,
          togglePresetJustPressed: false,
        };
        return current;
      },
      getPresetId: () => preset,
      setPresetId: (id) => {
        preset = id;
      },
      clearState: () => undefined,
    };
    const renderer: IRenderer = { render: () => undefined, resize: () => undefined };
    const storage = {
      getHighScore: () => persistedScore,
      setHighScore: (s: number) => {
        persistedScore = s;
      },
    };

    const engine = new GameEngine({ input, renderer, storage, rng: () => 0.1 });
    expect(engine.getState().phase).toBe('MENU');

    // Toggle preset on MENU
    engine.step(1 / 120);
    expect(engine.getState().presetId).toBe('fullsize');

    // Start game
    queued = { ...queued, confirmJustPressed: true };
    engine.step(1 / 120);
    expect(engine.getState().phase).toBe('PLAYING');

    // Advance 0.5s to earn survival points, then collide enemy with P1
    for (let i = 0; i < 60; i += 1) {
      engine.step(1 / 120);
    }
    const p0 = engine.getState().players[0];
    engine.getState().enemies.push(EnemyFactory.create('chaser', p0.position));
    engine.step(1 / 120);

    expect(engine.getState().phase).toBe('DEATH_FREEZE');
    expect(persistedScore).toBeGreaterThan(0);

    // Advance past 0.3s death freeze into GAME_OVER
    engine.step(GAME_CONFIG.timing.deathFreezeSec + 0.01);
    expect(engine.getState().phase).toBe('GAME_OVER');

    // Confirm during 0.4s input lock must be ignored
    queued = { ...queued, confirmJustPressed: true };
    engine.step(0.1);
    expect(engine.getState().phase).toBe('GAME_OVER');

    // After 0.4s lock expires, confirm triggers instant restart into PLAYING
    engine.step(GAME_CONFIG.timing.gameOverInputLockSec);
    queued = { ...queued, confirmJustPressed: true };
    engine.step(1 / 120);
    expect(engine.getState().phase).toBe('PLAYING');
    expect(engine.getState().kills).toBe(0);
  });
});
