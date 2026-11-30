import type {
  ILeaderboardRepository,
  LeaderboardEntry,
  ScoreSubmission,
} from '../core/ILeaderboardRepository';
import {
  clampLeaderboardLimit,
  validateScoreSubmission,
} from '../core/leaderboardValidation';

export type FetchLike = (
  input: string,
  init?: RequestInit,
) => Promise<Response>;

class SubmissionRejectedError extends Error {}

export class ApiLeaderboardRepository implements ILeaderboardRepository {
  private readonly baseUrl: string;
  private readonly fallback: ILeaderboardRepository;
  private readonly fetchFn: FetchLike;

  public constructor(
    fallback: ILeaderboardRepository,
    baseUrl: string = '/api',
    fetchFn: FetchLike = (input, init) => fetch(input, init),
  ) {
    this.fallback = fallback;
    this.baseUrl = baseUrl.replace(/\/+$/, '');
    this.fetchFn = fetchFn;
  }

  public async getTopScores(limit: number): Promise<LeaderboardEntry[]> {
    const safeLimit = clampLeaderboardLimit(limit);
    try {
      const response = await this.fetchFn(`${this.baseUrl}/scores?limit=${safeLimit}`, {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });
      if (!response.ok) {
        return this.fallback.getTopScores(safeLimit);
      }
      const data: unknown = await response.json();
      if (!Array.isArray(data)) {
        return this.fallback.getTopScores(safeLimit);
      }
      return data as LeaderboardEntry[];
    } catch {
      return this.fallback.getTopScores(safeLimit);
    }
  }

  public async submitScore(data: ScoreSubmission): Promise<LeaderboardEntry> {
    const validation = validateScoreSubmission(data);
    if (!validation.ok) {
      throw new SubmissionRejectedError(validation.error);
    }

    try {
      const response = await this.fetchFn(`${this.baseUrl}/scores`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(validation.value),
      });

      if (response.status >= 400 && response.status < 500) {
        const errorBody = (await response.json().catch(() => null)) as
          | { error?: string }
          | null;
        throw new SubmissionRejectedError(errorBody?.error ?? 'Invalid score submission.');
      }

      if (!response.ok) {
        return this.fallback.submitScore(validation.value);
      }

      return (await response.json()) as LeaderboardEntry;
    } catch (error) {
      if (error instanceof SubmissionRejectedError) {
        throw error;
      }
      return this.fallback.submitScore(validation.value);
    }
  }
}
