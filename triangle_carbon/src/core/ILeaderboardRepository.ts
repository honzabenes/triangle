export interface LeaderboardEntry {
  readonly id: number;
  readonly nickname: string;
  readonly score: number;
  readonly survivalTime: number;
  readonly kills: number;
  readonly createdAt: string;
}

export type ScoreSubmission = Omit<LeaderboardEntry, 'id' | 'createdAt'>;

export interface ILeaderboardRepository {
  getTopScores(limit: number): Promise<LeaderboardEntry[]>;
  submitScore(data: Omit<LeaderboardEntry, 'id' | 'createdAt'>): Promise<LeaderboardEntry>;
}
