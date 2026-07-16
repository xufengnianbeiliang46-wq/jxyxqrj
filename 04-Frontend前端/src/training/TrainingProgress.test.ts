import { describe, expect, it } from "vitest";
import { MemoryGameStorage } from "../game/GameRepository";
import { createTrainingTask } from "./TrainingTask";
import { calculateTrainingProgress, TrainingProgressRepository } from "./TrainingProgress";
import type { MistakeRecord } from "./MistakeLibrary";

describe("TrainingProgress", () => {
  it("calculates training count, accuracy, and mistake down trend", () => {
    const attempts = [
      { id: "a", taskId: "task-a", sourceId: "review-a", type: "mistake" as const, isCorrect: true, createdAt: "2026-07-16T00:00:00.000Z" },
      { id: "b", taskId: "task-b", sourceId: "review-b", type: "mistake" as const, isCorrect: false, createdAt: "2026-07-16T00:01:00.000Z" }
    ];
    const mistakes: MistakeRecord[] = [
      {
        id: "mistake-blunder",
        type: "blunder",
        label: "严重失误",
        count: 4,
        sources: [],
        bestImprovements: ["炮八平五"],
        firstSeenAt: "2026-07-16T00:00:00.000Z",
        lastSeenAt: "2026-07-16T00:00:00.000Z"
      }
    ];

    expect(calculateTrainingProgress(attempts, mistakes)).toMatchObject({
      trainingCount: 2,
      correctCount: 1,
      accuracy: 50,
      mistakeDownTrend: 25
    });
  });

  it("persists training attempts", () => {
    const repository = new TrainingProgressRepository(new MemoryGameStorage());
    const task = createTrainingTask({
      type: "mistake",
      title: "错题训练",
      fen: "fen",
      moves: [],
      bestMove: "炮八平五",
      answer: "炮八平五",
      explanation: "训练",
      difficulty: "hard",
      sourceId: "review-a"
    });

    repository.recordAttempt(task, true);

    expect(repository.listAttempts()).toHaveLength(1);
    expect(repository.getSummary().accuracy).toBe(100);
    repository.clear();
    expect(repository.listAttempts()).toEqual([]);
  });
});
