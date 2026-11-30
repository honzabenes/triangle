import type {
  ILeaderboardRepository,
  LeaderboardEntry,
  ScoreSubmission,
} from '../core/ILeaderboardRepository';
import {
  LEADERBOARD_RULES,
  sortLeaderboardEntries,
  validateScoreSubmission,
} from '../core/leaderboardValidation';

export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

const DEFAULT_STORAGE_KEY = 'tri_laser_arena_leaderboard_v1';

function isValidEntry(item: unknown): item is LeaderboardEntry {
  if (typeof item !== 'object' || item === null) return false;
  const r = item as Record<string, unknown>;
  return (
    typeof r['id'] === 'number' &&
    typeof r['nickname'] === 'string' &&
    typeof r['score'] === 'number' &&
    typeof r['survivalTime'] === 'number' &&
    typeof r['kills'] === 'number' &&
    typeof r['createdAt'] === 'string'
  );
}

export class LocalStorageLeaderboardRepository implements ILeaderboardRepository {
  private readonly store: KeyValueStore | null;
  private readonly storageKey: string;
  private memoryFallback: LeaderboardEntry[] = [];

  public constructor(store: KeyValueStore | null, storageKey: string = DEFAULT_STORAGE_KEY) {
    this.store = store;
    this.storageKey = storageKey;
  }

  public async getTopScores(limit: number): Promise<LeaderboardEntry[]> {
    return sortLeaderboardEntries(this.readAll(), limit);
  }

  public async submitScore(data: ScoreSubmission): Promise<LeaderboardEntry> {
    const validation = validateScoreSubmission(data);
    if (!validation.ok) {
      throw new Error(validation.error);
    }

    const existing = this.readAll();
    const maxId = existing.reduce((acc, item) => Math.max(acc, item.id), 0);
    const created: LeaderboardEntry = {
      id: maxId + 1,
      nickname: validation.value.nickname,
      score: validation.value.score,
      survivalTime: validation.value.survivalTime,
      kills: validation.value.kills,
      createdAt: new Date().toISOString(),
    };

    const next = sortLeaderboardEntries([...existing, created], LEADERBOARD_RULES.maxLimit);
    this.writeAll(next);
    return created;
  }

  private readAll(): LeaderboardEntry[] {
    if (!this.store) {
      return this.memoryFallback;
    }
    try {
      const raw = this.store.getItem(this.storageKey);
      if (!raw) return [];
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(isValidEntry);
    } catch {
      return this.memoryFallback;
    }
  }

  private writeAll(entries: readonly LeaderboardEntry[]): void {
    this.memoryFallback = [...entries];
    if (!this.store) return;
    try {
      this.store.setItem(this.storageKey, JSON.stringify(entries));
    } catch {
      // Ignore quota or private-mode restrictions; memoryFallback keeps session scores.
    }
  }
}
