import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve } from '@hono/node-server';
import { Hono } from 'hono';
import type { ILeaderboardRepository } from '../src/core/ILeaderboardRepository';
import {
  clampLeaderboardLimit,
  validateScoreSubmission,
} from '../src/core/leaderboardValidation';
import { createSqliteLeaderboardRepository } from './database';

export function createLeaderboardApp(repository: ILeaderboardRepository): Hono {
  const app = new Hono();

  app.get('/api/scores', async (c) => {
    const limit = clampLeaderboardLimit(c.req.query('limit'));
    const scores = await repository.getTopScores(limit);
    return c.json(scores, 200);
  });

  app.post('/api/scores', async (c) => {
    let body: unknown;
    try {
      body = await c.req.json();
    } catch {
      return c.json({ error: 'Invalid JSON payload.' }, 400);
    }

    const validation = validateScoreSubmission(body);
    if (!validation.ok) {
      return c.json({ error: validation.error }, 400);
    }

    const created = await repository.submitScore(validation.value);
    return c.json(created, 201);
  });

  return app;
}

const isEntrypoint =
  typeof process.argv[1] === 'string' &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isEntrypoint) {
  const port = Number(process.env['PORT']) || 3001;
  const dbPath = path.resolve(process.cwd(), 'data', 'leaderboard.db');
  const repository = createSqliteLeaderboardRepository(dbPath);
  const app = createLeaderboardApp(repository);

  const server = serve({ fetch: app.fetch, port }, (info) => {
    console.log(`[leaderboard-api] Listening on http://localhost:${info.port}`);
    console.log(`[leaderboard-api] SQLite database ready at ${dbPath}`);
  });

  const shutdown = (): void => {
    server.close();
    repository.close();
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}
