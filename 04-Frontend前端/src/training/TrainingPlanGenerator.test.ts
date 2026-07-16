import { describe, expect, it } from "vitest";
import type { CoachReport } from "./CoachReport";
import type { MistakeRecord } from "./MistakeLibrary";
import { generateTrainingPlan } from "./TrainingPlanGenerator";

describe("TrainingPlanGenerator", () => {
  it("generates 7-day and 30-day career training plans", () => {
    const coachReport: CoachReport = {
      strengthTrend: "needs-focus",
      trendText: "需要强化",
      advantages: [],
      weaknesses: ["严重失误"],
      recommendations: ["每天训练严重失误类型 5 题。"],
      generatedAt: "2026-07-16T00:00:00.000Z"
    };
    const mistakes: MistakeRecord[] = [
      {
        id: "mistake-blunder",
        type: "blunder",
        label: "严重失误",
        count: 2,
        sources: [],
        bestImprovements: ["炮八平五"],
        firstSeenAt: "2026-07-16T00:00:00.000Z",
        lastSeenAt: "2026-07-16T00:00:00.000Z"
      }
    ];

    const sevenDay = generateTrainingPlan(7, coachReport, mistakes, {
      trainingCount: 2,
      correctCount: 1,
      accuracy: 50,
      mistakeDownTrend: 20,
      latestAttemptAt: null
    });
    const thirtyDay = generateTrainingPlan(30, coachReport, mistakes, {
      trainingCount: 2,
      correctCount: 1,
      accuracy: 50,
      mistakeDownTrend: 20,
      latestAttemptAt: null
    });

    expect(sevenDay.days).toHaveLength(7);
    expect(thirtyDay.days).toHaveLength(30);
    expect(sevenDay.days[0]).toMatchObject({
      day: 1,
      focus: "严重失误"
    });
    expect(thirtyDay.summary).toContain("长周期计划");
  });
});
