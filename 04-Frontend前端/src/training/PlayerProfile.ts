import type { GameRecord } from "../game/GameRecord";
import type { ReviewSession } from "../review/ReviewRecord";
import type { ErrorTrendAnalysis } from "./ErrorTrendAnalyzer";
import type { PlayerRating } from "./RatingSystem";
import type { TrainingProgressSummary } from "./TrainingProgress";

export interface PlayerProfile {
  totalGames: number;
  trainingCount: number;
  accuracy: number;
  errorTrend: number;
  aiRating: number;
  ratingLabel: string;
  latestReviewAt: string | null;
}

export function createPlayerProfile(
  games: GameRecord[],
  sessions: ReviewSession[],
  progress: TrainingProgressSummary,
  errorTrend: ErrorTrendAnalysis,
  rating: PlayerRating
): PlayerProfile {
  return {
    totalGames: games.length,
    trainingCount: progress.trainingCount,
    accuracy: progress.accuracy,
    errorTrend: errorTrend.improvementSpeed,
    aiRating: rating.overall,
    ratingLabel: rating.label,
    latestReviewAt: latestReviewAt(sessions)
  };
}

function latestReviewAt(sessions: ReviewSession[]): string | null {
  return sessions.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0]?.updatedAt ?? null;
}
