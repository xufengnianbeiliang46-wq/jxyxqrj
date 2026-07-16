import type { GameStorage } from "../game/GameRepository";
import { MemoryGameStorage } from "../game/GameRepository";
import { isReviewIssue, type ReviewRecord, type ReviewSeverity } from "../review/ReviewRecord";

const STORAGE_KEY = "jxy-xiangqi-mistake-library";

export type MistakeType = "inaccuracy" | "mistake" | "blunder";

export interface MistakeSource {
  gameId: string;
  reviewId: string;
  moveNumber: number;
  userMove: string;
  fen: string;
}

export interface MistakeRecord {
  id: string;
  type: MistakeType;
  label: string;
  count: number;
  sources: MistakeSource[];
  bestImprovements: string[];
  firstSeenAt: string;
  lastSeenAt: string;
}

export class MistakeLibrary {
  constructor(private readonly storage: GameStorage = getDefaultStorage()) {}

  save(records: MistakeRecord[]): MistakeRecord[] {
    this.storage.setItem(STORAGE_KEY, JSON.stringify(sortMistakes(records)));
    return records;
  }

  list(): MistakeRecord[] {
    const raw = this.storage.getItem(STORAGE_KEY);

    if (!raw) {
      return [];
    }

    try {
      return sortMistakes(JSON.parse(raw) as MistakeRecord[]);
    } catch {
      return [];
    }
  }

  refreshFromReviews(reviews: ReviewRecord[]): MistakeRecord[] {
    return this.save(buildMistakeLibrary(reviews));
  }

  clear(): void {
    this.storage.removeItem(STORAGE_KEY);
  }
}

export function buildMistakeLibrary(reviews: ReviewRecord[]): MistakeRecord[] {
  const groups = new Map<MistakeType, MistakeRecord>();

  for (const review of reviews) {
    if (!isMistakeType(review.severity)) {
      continue;
    }

    const current = groups.get(review.severity) ?? createEmptyMistakeRecord(review.severity);
    current.count += 1;
    current.sources.push({
      gameId: review.gameId,
      reviewId: review.id,
      moveNumber: review.moveNumber,
      userMove: review.userMove,
      fen: review.fen
    });

    if (review.bestMove && !current.bestImprovements.includes(review.bestMove)) {
      current.bestImprovements.push(review.bestMove);
    }

    groups.set(review.severity, current);
  }

  return sortMistakes([...groups.values()]);
}

export function mistakeTypeLabel(type: MistakeType): string {
  const labels: Record<MistakeType, string> = {
    inaccuracy: "疑问手",
    mistake: "错着",
    blunder: "严重失误"
  };

  return labels[type];
}

export function isMistakeType(severity: ReviewSeverity): severity is MistakeType {
  return isReviewIssue(severity);
}

function createEmptyMistakeRecord(type: MistakeType): MistakeRecord {
  const now = new Date().toISOString();

  return {
    id: `mistake-${type}`,
    type,
    label: mistakeTypeLabel(type),
    count: 0,
    sources: [],
    bestImprovements: [],
    firstSeenAt: now,
    lastSeenAt: now
  };
}

function sortMistakes(records: MistakeRecord[]): MistakeRecord[] {
  const severityRank: Record<MistakeType, number> = {
    blunder: 0,
    mistake: 1,
    inaccuracy: 2
  };

  return [...records].sort((a, b) => severityRank[a.type] - severityRank[b.type] || b.count - a.count);
}

function getDefaultStorage(): GameStorage {
  if (typeof localStorage !== "undefined") {
    return localStorage;
  }

  return new MemoryGameStorage();
}
