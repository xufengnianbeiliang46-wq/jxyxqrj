import type { GameStorage } from "../game/GameRepository";
import { MemoryGameStorage } from "../game/GameRepository";
import type { ReviewRecord } from "./ReviewRecord";

const STORAGE_KEY = "jxy-xiangqi-reviews";

export class ReviewRepository {
  constructor(private readonly storage: GameStorage = getDefaultStorage()) {}

  saveReview(review: ReviewRecord | ReviewRecord[]): ReviewRecord[] {
    const reviews = Array.isArray(review) ? review : [review];
    const ids = new Set(reviews.map((item) => item.id));
    const nextReviews = [...reviews, ...this.listReviews().filter((item) => !ids.has(item.id))];
    this.writeReviews(nextReviews);
    return reviews;
  }

  loadReview(gameId: string): ReviewRecord[] {
    return this.listReviews().filter((review) => review.gameId === gameId);
  }

  listReviews(): ReviewRecord[] {
    const raw = this.storage.getItem(STORAGE_KEY);

    if (!raw) {
      return [];
    }

    try {
      const parsed = JSON.parse(raw) as ReviewRecord[];
      return sortReviewTimeline(parsed);
    } catch {
      return [];
    }
  }

  private writeReviews(reviews: ReviewRecord[]): void {
    this.storage.setItem(STORAGE_KEY, JSON.stringify(sortReviewTimeline(reviews)));
  }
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
