import { describe, expect, it } from 'vitest';
import { createSqliteLeaderboardRepository } from '../server/database';
import { createLeaderboardApp } from '../server/index';
import type { LeaderboardEntry } from '../src/core/ILeaderboardRepository';
import {
  sortLeaderboardEntries,
  validateScoreSubmission,
} from '../src/core/leaderboardValidation';
import { ApiLeaderboardRepository } from '../src/infrastructure/ApiLeaderboardRepository';
import {
  type KeyValueStore,
  LocalStorageLeaderboardRepository,
} from '../src/infrastructure/LocalStorageLeaderboardRepository';

function createMemoryStore(): KeyValueStore {
  const map = new Map<string, string>();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
  };
}

describe('Leaderboard validation and sorting', () => {
  it('trims valid nicknames and rejects empty, overlong, negative, or non-finite values', () => {
    const valid = validateScoreSubmission({
      nickname: '  NeonTrio  ',
      score: 1250,
      survivalTime: 45.25,
      kills: 30,
    });
    expect(valid.ok).toBe(true);
    if (valid.ok) {
      expect(valid.value.nickname).toBe('NeonTrio');
    }

    expect(
      validateScoreSubmission({ nickname: '   ', score: 10, survivalTime: 5, kills: 1 }).ok,
    ).toBe(false);
    expect(
      validateScoreSubmission({
        nickname: '12345678901234567',
        score: 10,
        survivalTime: 5,
        kills: 1,
      }).ok,
    ).toBe(false);
    expect(
      validateScoreSubmission({ nickname: 'TeamA', score: -1, survivalTime: 5, kills: 0 }).ok,
    ).toBe(false);
    expect(
      validateScoreSubmission({
        nickname: 'TeamA',
        score: Number.POSITIVE_INFINITY,
        survivalTime: 5,
        kills: 0,
      }).ok,
    ).toBe(false);
    expect(
      validateScoreSubmission({ nickname: 'TeamA', score: 10, survivalTime: Number.NaN, kills: 0 })
        .ok,
    ).toBe(false);
  });

  it('enforces kills plausibility bound kills <= Math.ceil(survivalTime * 20)', () => {
    expect(
      validateScoreSubmission({ nickname: 'Fast', score: 500, survivalTime: 10, kills: 200 }).ok,
    ).toBe(true);
    expect(
      validateScoreSubmission({ nickname: 'TooFast', score: 500, survivalTime: 10, kills: 201 }).ok,
    ).toBe(false);
    expect(
      validateScoreSubmission({ nickname: 'Zero', score: 0, survivalTime: 0, kills: 0 }).ok,
    ).toBe(true);
    expect(
      validateScoreSubmission({ nickname: 'ZeroHack', score: 25, survivalTime: 0, kills: 1 }).ok,
    ).toBe(false);
  });

  it('sorts descending by score, then survivalTime, then kills, and enforces Top-N limit', () => {
    const entries: LeaderboardEntry[] = [
      { id: 1, nickname: 'Low', score: 100, survivalTime: 10, kills: 2, createdAt: '2026-01-01T00:00:00Z' },
      { id: 2, nickname: 'TieShort', score: 500, survivalTime: 20, kills: 15, createdAt: '2026-01-01T00:00:01Z' },
      { id: 3, nickname: 'TieLong', score: 500, survivalTime: 35, kills: 10, createdAt: '2026-01-01T00:00:02Z' },
      { id: 4, nickname: 'Top', score: 900, survivalTime: 50, kills: 30, createdAt: '2026-01-01T00:00:03Z' },
    ];

    const top3 = sortLeaderboardEntries(entries, 3);
    expect(top3.map((e) => e.nickname)).toEqual(['Top', 'TieLong', 'TieShort']);
  });
});

describe('LocalStorageLeaderboardRepository & ApiLeaderboardRepository fallback', () => {
  it('persists, sorts, and returns Top-10 from LocalStorageLeaderboardRepository', async () => {
    const store = createMemoryStore();
    const repo = new LocalStorageLeaderboardRepository(store);

    for (let i = 1; i <= 12; i += 1) {
      await repo.submitScore({
        nickname: `Team${i}`,
        score: i * 100,
        survivalTime: i * 5,
        kills: i * 2,
      });
    }

    const top10 = await repo.getTopScores(10);
    expect(top10).toHaveLength(10);
    expect(top10[0]?.nickname).toBe('Team12');
    expect(top10[9]?.nickname).toBe('Team3');
  });

  it('falls back gracefully to local repository when API is unreachable, but surfaces 400 errors', async () => {
    const localRepo = new LocalStorageLeaderboardRepository(createMemoryStore());
    const offlineApi = new ApiLeaderboardRepository(localRepo, '/api', async () => {
      throw new TypeError('Failed to fetch');
    });

    const saved = await offlineApi.submitScore({
      nickname: 'OfflineSquad',
      score: 420,
      survivalTime: 18.5,
      kills: 11,
    });
    expect(saved.nickname).toBe('OfflineSquad');

    const top = await offlineApi.getTopScores(10);
    expect(top).toHaveLength(1);
    expect(top[0]?.score).toBe(420);

    const rejectingApi = new ApiLeaderboardRepository(
      localRepo,
      '/api',
      async () =>
        new Response(JSON.stringify({ error: 'Rejected by server' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        }),
    );

    await expect(
      rejectingApi.submitScore({
        nickname: 'ValidName',
        score: 100,
        survivalTime: 5,
        kills: 2,
      }),
    ).rejects.toThrow('Rejected by server');
  });
});

describe('SQLite + Hono leaderboard backend API', () => {
  it('creates schema, persists POST /api/scores, validates payloads, and returns sorted GET /api/scores', async () => {
    const dbRepo = createSqliteLeaderboardRepository(':memory:');
    const app = createLeaderboardApp(dbRepo);

    try {
      const badRes = await app.request('/api/scores', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nickname: 'Cheater', score: 9999, survivalTime: 2, kills: 999 }),
      });
      expect(badRes.status).toBe(400);

      const post1 = await app.request('/api/scores', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nickname: '  Alpha  ', score: 650, survivalTime: 30.2, kills: 18 }),
      });
      expect(post1.status).toBe(201);
      const created1 = (await post1.json()) as LeaderboardEntry;
      expect(created1.nickname).toBe('Alpha');
      expect(created1.id).toBeGreaterThan(0);

      const post2 = await app.request('/api/scores', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nickname: 'Omega', score: 1100, survivalTime: 48.0, kills: 32 }),
      });
      expect(post2.status).toBe(201);

      const listRes = await app.request('/api/scores?limit=10');
      expect(listRes.status).toBe(200);
      const list = (await listRes.json()) as LeaderboardEntry[];
      expect(list.map((e) => e.nickname)).toEqual(['Omega', 'Alpha']);
    } finally {
      dbRepo.close();
    }
  });
});
