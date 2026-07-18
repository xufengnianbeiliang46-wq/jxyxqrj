import type { GameStorage } from "../game/GameRepository";
import { MemoryGameStorage } from "../game/GameRepository";
import type { GameRecord } from "../game/GameRecord";
import {
  createReviewRecord,
  createReviewSession,
  type ReviewAnalysisSummary,
  type ReviewRecord,
  type ReviewSession
} from "./ReviewRecord";

const REVIEW_STORAGE_KEY = "jxy-xiangqi-reviews";
const SESSION_STORAGE_KEY = "jxy-xiangqi-review-sessions";

export class ReviewRepository {
  constructor(private readonly storage: GameStorage = getDefaultStorage()) {}

  saveReview(review: ReviewRecord | ReviewRecord[]): ReviewRecord[] {
    const reviews = Array.isArray(review) ? review : [review];
    const ids = new Set(reviews.map((item) => item.id));
    const nextReviews = [...reviews, ...this.readLegacyReviews().filter((item) => !ids.has(item.id))];
    this.writeReviews(nextReviews);
    return reviews;
  }

  saveReviewSession(
    game: GameRecord,
    reviews: ReviewRecord[],
    summaryInput: Partial<Pick<ReviewAnalysisSummary, "engineName" | "depth" | "createdAt">> = {}
  ): ReviewSession {
    const session = createReviewSession(game, reviews, summaryInput);
    const sessions = this.listReviewSessions().filter((item) => item.id !== session.id && item.game.id !== game.id);
    this.writeReviewSessions([session, ...sessions]);
    this.saveReview(reviews);
    return session;
  }

  loadReview(gameId: string): ReviewRecord[] {
    return this.listReviews().filter((review) => review.gameId === gameId);
  }

  loadReviewSession(idOrGameId: string): ReviewSession | null {
    return this.listReviewSessions().find((session) => session.id === idOrGameId || session.game.id === idOrGameId) ?? null;
  }

  listReviews(): ReviewRecord[] {
    const reviewById = new Map<string, ReviewRecord>();

    for (const review of this.readLegacyReviews()) {
      reviewById.set(review.id, review);
    }

    for (const session of this.listReviewSessions()) {
      for (const review of session.reviews) {
        reviewById.set(review.id, review);
      }
    }

    return sortReviewTimeline([...reviewById.values()]);
  }

  listReviewSessions(): ReviewSession[] {
    const raw = this.storage.getItem(SESSION_STORAGE_KEY);

    if (!raw) {
      return [];
    }

    try {
      const parsed = JSON.parse(raw) as ReviewSession[];
      return parsed
        .map((session) => ({
          ...session,
          game: {
            ...session.game,
            analysis: session.game.analysis ?? [],
            moveAnalyses: session.game.moveAnalyses ?? []
          },
          reviews: session.reviews.map(normalizeReviewRecord),
          analysisSummary: {
            ...session.analysisSummary,
            critical: session.analysisSummary.critical ?? 0
          }
        }))
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    } catch {
      return [];
    }
  }

  deleteReviewSession(idOrGameId: string): void {
    const sessions = this.listReviewSessions();
    const target = sessions.find((session) => session.id === idOrGameId || session.game.id === idOrGameId);

    if (!target) {
      return;
    }

    this.writeReviewSessions(sessions.filter((session) => session.id !== target.id));
    this.writeReviews(this.readLegacyReviews().filter((review) => review.gameId !== target.game.id));
  }

  private writeReviews(reviews: ReviewRecord[]): void {
    this.storage.setItem(REVIEW_STORAGE_KEY, JSON.stringify(sortReviewTimeline(reviews)));
  }

  private readLegacyReviews(): ReviewRecord[] {
    const raw = this.storage.getItem(REVIEW_STORAGE_KEY);

    if (!raw) {
      return [];
    }

    try {
      const parsed = JSON.parse(raw) as ReviewRecord[];
      return sortReviewTimeline(parsed.map(normalizeReviewRecord));
    } catch {
      return [];
    }
  }

  private writeReviewSessions(sessions: ReviewSession[]): void {
    this.storage.setItem(SESSION_STORAGE_KEY, JSON.stringify(sessions.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))));
  }
}

function normalizeReviewRecord(review: ReviewRecord): ReviewRecord {
  return createReviewRecord({
    ...review,
    category: review.category,
    mover: review.mover,
    depth: review.depth,
    principalVariation: review.principalVariation,
    principalVariationNotation: review.principalVariationNotation,
    bestMoveNotation: review.bestMoveNotation,
    thinkingTimeMs: review.thinkingTimeMs,
    moveTimeMs: review.moveTimeMs
  });
}

export function sortReviewTimeline(reviews: ReviewRecord[]): ReviewRecord[] {
  return [...reviews].sort((a, b) => a.gameId.localeCompare(b.gameId) || a.moveNumber - b.moveNumber);
}

function getDefaultStorage(): GameStorage {
  if (typeof localStorage !== "undefined") {
    return localStorage;
  }

  return new MemoryGameStorage();
}
