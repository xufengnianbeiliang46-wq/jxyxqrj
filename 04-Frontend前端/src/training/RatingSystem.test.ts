import { describe, expect, it } from "vitest";
import type { MistakeRecord } from "./MistakeLibrary";
import { calculatePlayerRating } from "./RatingSystem";
import { createTrainingTask } from "./TrainingTask";

describe("RatingSystem", () => {
  it("generates opening, middlegame, endgame, and overall ratings", () => {
    const task = {
      ...createTrainingTask({
        type: "opening",
        title: "开局",
        fen: "fen",
        moves: [],
        bestMove: "炮二平五",
        answer: "中炮",
        explanation: "开局",
        difficulty: "easy",
        sourceId: "opening"
      }),
      completedAt: "2026-07-16T00:00:00.000Z",
      correctCount: 1
    };
    const mistakes: MistakeRecord[] = [
      {
        id: "mistake-blunder",
        type: "blunder",
        label: "严重失误",
        count: 1,
        sources: [],
        bestImprovements: [],
        firstSeenAt: "2026-07-16T00:00:00.000Z",
        lastSeenAt: "2026-07-16T00:00:00.000Z"
      }
    ];

    const rating = calculatePlayerRating([task], mistakes, {
      trainingCount: 5,
      correctCount: 4,
      accuracy: 80,
      mistakeDownTrend: 40,
      latestAttemptAt: "2026-07-16T00:00:00.000Z"
    });

    expect(rating.opening).toBeGreaterThan(80);
    expect(rating.middlegame).toBeGreaterThan(60);
    expect(rating.overall).toBeGreaterThan(60);
    expect(["进阶", "高阶", "职业级"]).toContain(rating.label);
  });
});
