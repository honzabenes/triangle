import type { LeaderboardEntry, ScoreSubmission } from './ILeaderboardRepository';

export const LEADERBOARD_RULES = {
  minNicknameLength: 1,
  maxNicknameLength: 16,
  maxKillsPerSecond: 20,
  defaultLimit: 10,
  maxLimit: 50,
} as const;

export type ValidationResult =
  | { readonly ok: true; readonly value: ScoreSubmission }
  | { readonly ok: false; readonly error: string };

function isNonNegativeFinite(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

export function validateScoreSubmission(raw: unknown): ValidationResult {
  if (typeof raw !== 'object' || raw === null) {
    return { ok: false, error: 'Payload must be a JSON object.' };
  }

  const record = raw as Record<string, unknown>;
  if (typeof record['nickname'] !== 'string') {
    return { ok: false, error: 'Nickname must be a string.' };
  }

  const nickname = record['nickname'].trim();
  if (
    nickname.length < LEADERBOARD_RULES.minNicknameLength ||
    nickname.length > LEADERBOARD_RULES.maxNicknameLength
  ) {
    return {
      ok: false,
      error: `Nickname must be ${LEADERBOARD_RULES.minNicknameLength}–${LEADERBOARD_RULES.maxNicknameLength} characters.`,
    };
  }

  const score = record['score'];
  const survivalTime = record['survivalTime'];
  const kills = record['kills'];

  if (!isNonNegativeFinite(score)) {
    return { ok: false, error: 'Score must be a non-negative finite number.' };
  }
  if (!isNonNegativeFinite(survivalTime)) {
    return { ok: false, error: 'Survival time must be a non-negative finite number.' };
  }
  if (!isNonNegativeFinite(kills) || !Number.isInteger(kills)) {
    return { ok: false, error: 'Kills must be a non-negative integer.' };
  }

  const maxPlausibleKills = Math.ceil(survivalTime * LEADERBOARD_RULES.maxKillsPerSecond);
  if (kills > maxPlausibleKills) {
    return {
      ok: false,
      error: `Kills (${kills}) exceed plausible maximum (${maxPlausibleKills}) for survival time.`,
    };
  }

  return {
    ok: true,
    value: {
      nickname,
      score: Math.floor(score),
      survivalTime: Math.round(survivalTime * 1000) / 1000,
      kills,
    },
  };
}

export function clampLeaderboardLimit(rawLimit: unknown): number {
  const parsed =
    typeof rawLimit === 'number'
      ? rawLimit
      : typeof rawLimit === 'string' && rawLimit.trim() !== ''
        ? Number(rawLimit)
        : LEADERBOARD_RULES.defaultLimit;

  if (!Number.isFinite(parsed) || parsed < 1) {
    return LEADERBOARD_RULES.defaultLimit;
  }
  return Math.min(Math.floor(parsed), LEADERBOARD_RULES.maxLimit);
}

export function sortLeaderboardEntries(
  entries: readonly LeaderboardEntry[],
  limit: number = LEADERBOARD_RULES.defaultLimit,
): LeaderboardEntry[] {
  const safeLimit = clampLeaderboardLimit(limit);
  return [...entries]
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (b.survivalTime !== a.survivalTime) return b.survivalTime - a.survivalTime;
      if (b.kills !== a.kills) return b.kills - a.kills;
      const dateCmp = a.createdAt.localeCompare(b.createdAt);
      return dateCmp !== 0 ? dateCmp : a.id - b.id;
    })
    .slice(0, safeLimit);
}
