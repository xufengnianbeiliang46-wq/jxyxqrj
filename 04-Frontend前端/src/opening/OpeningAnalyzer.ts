import type { GameRecord, GameResult } from "../game/GameRecord";
import { moveRecordToNotation } from "../game/MoveNotation";
import { createOpeningRecord, type OpeningRecord } from "./OpeningBook";

const DEFAULT_OPENING_DEPTH = 10;

interface OpeningBucket {
  moves: string[];
  fen: string;
  usageCount: number;
  finishedCount: number;
  score: number;
  createdAt: string;
}

export class OpeningAnalyzer {
  static analyzeGames(games: GameRecord[], depth = DEFAULT_OPENING_DEPTH): OpeningRecord[] {
    return analyzeOpeningRecords(games, depth);
  }
}

export function analyzeOpeningRecords(games: GameRecord[], depth = DEFAULT_OPENING_DEPTH): OpeningRecord[] {
  const buckets = new Map<string, OpeningBucket>();

  games.forEach((game) => {
    const openingMoves = game.moves.slice(0, depth);

    if (openingMoves.length === 0) {
      return;
    }

    const moves = openingMoves.map(moveRecordToNotation);
    const key = moves.join("|");
    const existing = buckets.get(key);
    const score = resultScore(game.result);
    const finishedCount = score === null ? 0 : 1;
    const fen = openingMoves[openingMoves.length - 1]?.fenAfter ?? game.currentFen;

    if (existing) {
      existing.usageCount += 1;
      existing.finishedCount += finishedCount;
      existing.score += score ?? 0;
      existing.createdAt = existing.createdAt < game.createdAt ? existing.createdAt : game.createdAt;
      return;
    }

    buckets.set(key, {
      moves,
      fen,
      usageCount: 1,
      finishedCount,
      score: score ?? 0,
      createdAt: game.createdAt
    });
  });

  return Array.from(buckets.values())
    .map((bucket) =>
      createOpeningRecord({
        name: inferOpeningName(bucket.moves),
        moves: bucket.moves,
        fen: bucket.fen,
        tags: createOpeningTags(bucket.moves),
        usageCount: bucket.usageCount,
        winRate: calculateWinRate(bucket.score, bucket.finishedCount),
        createdAt: bucket.createdAt
      })
    )
    .sort((a, b) => b.usageCount - a.usageCount || b.winRate - a.winRate || a.name.localeCompare(b.name, "zh-CN"));
}

function resultScore(result: GameResult): number | null {
  if (result === "red-win") {
    return 1;
  }

  if (result === "draw") {
    return 0.5;
  }

  if (result === "black-win") {
    return 0;
  }

  return null;
}

function calculateWinRate(score: number, finishedCount: number): number {
  if (finishedCount === 0) {
    return 0;
  }

  return Math.round((score / finishedCount) * 1000) / 10;
}

function inferOpeningName(moves: string[]): string {
  const firstMove = moves[0] ?? "";

  if (firstMove === "炮二平五" || firstMove === "炮八平五") {
    return "中炮开局";
  }

  if (firstMove === "马二进三" || firstMove === "马八进七") {
    return "起马局";
  }

  if (firstMove === "相三进五" || firstMove === "相七进五") {
    return "飞相局";
  }

  if (firstMove === "兵七进一" || firstMove === "兵三进一") {
    return "挺兵局";
  }

  return moves.length > 0 ? `${firstMove} 开局` : "未命名开局";
}

function createOpeningTags(moves: string[]): string[] {
  const tags = ["自动统计", `前${Math.min(moves.length, DEFAULT_OPENING_DEPTH)}步`];

  if (moves.includes("炮二平五") || moves.includes("炮八平五")) {
    tags.push("中炮");
  }

  if (moves.includes("马8进7") || moves.includes("马2进3")) {
    tags.push("屏风马");
  }

  return tags;
}
