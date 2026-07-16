import { describe, expect, it } from "vitest";
import type { MistakeRecord } from "./MistakeLibrary";
import { analyzeErrorTrend } from "./ErrorTrendAnalyzer";

describe("ErrorTrendAnalyzer", () => {
  it("analyzes error changes, speed, and long-term weaknesses", () => {
    const mistakes: MistakeRecord[] = [
      createMistake("blunder", 3),
      createMistake("mistake", 1)
    ];
    const attempts = [
      { id: "a", taskId: "t1", sourceId: "s1", type: "mistake" as const, isCorrect: true, createdAt: "2026-07-16T00:00:00.000Z" },
      { id: "b", taskId: "t2", sourceId: "s2", type: "mistake" as const, isCorrect: false, createdAt: "2026-07-16T00:01:00.000Z" }
    ];

    const trend = analyzeErrorTrend(mistakes, attempts);

    expect(trend.points).toHaveLength(2);
    expect(trend.improvementSpeed).toBe(25);
    expect(trend.longTermWeaknesses).toEqual(["blunder"]);
    expect(trend.summary).toContain("长期弱点");
  });
});

function createMistake(type: MistakeRecord["type"], count: number): MistakeRecord {
  return {
    id: `mistake-${type}`,
    type,
    label: type,
    count,
    sources: [],
    bestImprovements: ["炮八平五"],
    firstSeenAt: "2026-07-16T00:00:00.000Z",
    lastSeenAt: "2026-07-16T00:00:00.000Z"
  };
}
