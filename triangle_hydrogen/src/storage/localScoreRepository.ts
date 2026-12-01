import type { ScoreRecord } from '../domain/model/types';
import type { IScoreRepository } from '../engine/ports';

const STORAGE_KEY = 'trilaser.bestScore.v1';

export class LocalScoreRepository implements IScoreRepository {
  load(): ScoreRecord {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return { bestScore: 0, bestSurvivalSeconds: 0 };
      }
      const parsed = JSON.parse(raw) as Partial<ScoreRecord>;
      return {
        bestScore: typeof parsed.bestScore === 'number' ? parsed.bestScore : 0,
        bestSurvivalSeconds:
          typeof parsed.bestSurvivalSeconds === 'number' ? parsed.bestSurvivalSeconds : 0,
      };
    } catch {
      return { bestScore: 0, bestSurvivalSeconds: 0 };
    }
  }

  saveIfBest(score: number, survivalSeconds: number): { record: ScoreRecord; isNewBest: boolean } {
    const current = this.load();
    const isNewBest = score > current.bestScore;
    const nextRecord: ScoreRecord = {
      bestScore: Math.max(current.bestScore, score),
      bestSurvivalSeconds: Math.max(current.bestSurvivalSeconds, survivalSeconds),
    };

    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextRecord));
    } catch {
      // Ignore storage quota or private-mode restrictions.
    }

    return { record: nextRecord, isNewBest };
  }
}
