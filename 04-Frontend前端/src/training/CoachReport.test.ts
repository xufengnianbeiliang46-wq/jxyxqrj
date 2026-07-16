import { describe, expect, it } from "vitest";
import type { MistakeRecord } from "./MistakeLibrary";
import { generateCoachReport } from "./CoachReport";
import { createTrainingTask } from "./TrainingTask";

describe("CoachReport", () => {
  it("generates a professional training report from progress and mistakes", () => {
    const tasks = [
      {
        ...createTrainingTask({
          type: "opening",
          title: "开局识别",
          fen: "fen",
          moves: ["炮二平五"],
          bestMove: "炮二平五",
          answer: "中炮",
          explanation: "开局训练",
          difficulty: "easy",
          sourceId: "opening-a"
        }),
        completedAt: "2026-07-16T00:00:00.000Z",
        correctCount: 1
      }
    ];
    const mistakes: MistakeRecord[] = [
      {
        id: "mistake-blunder",
        type: "blunder",
        label: "严重失误",
        count: 3,
        sources: [],
        bestImprovements: ["炮八平五"],
        firstSeenAt: "2026-07-16T00:00:00.000Z",
        lastSeenAt: "2026-07-16T00:00:00.000Z"
      }
    ];

    const report = generateCoachReport(tasks, mistakes, {
      trainingCount: 10,
      correctCount: 8,
      accuracy: 80,
      mistakeDownTrend: 40,
      latestAttemptAt: "2026-07-16T00:00:00.000Z"
    });

    expect(report.strengthTrend).toBe("rising");
    expect(report.advantages.join(" ")).toContain("开局记忆");
    expect(report.weaknesses.join(" ")).toContain("严重失误出现 3 次");
    expect(report.recommendations.join(" ")).toContain("炮八平五");
  });
});
