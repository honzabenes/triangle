import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';
import type {
  ILeaderboardRepository,
  LeaderboardEntry,
  ScoreSubmission,
} from '../src/core/ILeaderboardRepository';
import {
  clampLeaderboardLimit,
  validateScoreSubmission,
} from '../src/core/leaderboardValidation';

interface ScoreRow {
  readonly id: number;
  readonly nickname: string;
  readonly score: number;
  readonly survival_time: number;
  readonly kills: number;
  readonly created_at: string;
}

export interface SqliteLeaderboardRepository extends ILeaderboardRepository {
  close(): void;
}

function mapRow(row: ScoreRow): LeaderboardEntry {
  return {
    id: row.id,
    nickname: row.nickname,
    score: row.score,
    survivalTime: row.survival_time,
    kills: row.kills,
    createdAt: row.created_at,
  };
}

export function createSqliteLeaderboardRepository(
  dbPath: string,
): SqliteLeaderboardRepository {
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }

  const db = new Database(dbPath);
  if (dbPath !== ':memory:') {
    db.pragma('journal_mode = WAL');
  }

  db.exec(`
    CREATE TABLE IF NOT EXISTS scores (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nickname TEXT NOT NULL,
      score INTEGER NOT NULL,
      survival_time REAL NOT NULL,
      kills INTEGER NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_scores_ranking
      ON scores (score DESC, survival_time DESC, kills DESC, created_at ASC, id ASC);
  `);

  const selectTopStmt = db.prepare<[number], ScoreRow>(`
    SELECT id, nickname, score, survival_time, kills, created_at
    FROM scores
    ORDER BY score DESC, survival_time DESC, kills DESC, created_at ASC, id ASC
    LIMIT ?
  `);

  const insertStmt = db.prepare<[string, number, number, number, string]>(`
    INSERT INTO scores (nickname, score, survival_time, kills, created_at)
    VALUES (?, ?, ?, ?, ?)
  `);

  return {
    async getTopScores(limit: number): Promise<LeaderboardEntry[]> {
      const safeLimit = clampLeaderboardLimit(limit);
      return selectTopStmt.all(safeLimit).map(mapRow);
    },

    async submitScore(data: ScoreSubmission): Promise<LeaderboardEntry> {
      const validation = validateScoreSubmission(data);
      if (!validation.ok) {
        throw new Error(validation.error);
      }
      const { nickname, score, survivalTime, kills } = validation.value;
      const createdAt = new Date().toISOString();
      const info = insertStmt.run(nickname, score, survivalTime, kills, createdAt);
      return {
        id: Number(info.lastInsertRowid),
        nickname,
        score,
        survivalTime,
        kills,
        createdAt,
      };
    },

    close(): void {
      db.close();
    },
  };
}
