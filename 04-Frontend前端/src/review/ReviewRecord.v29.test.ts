import { describe, expect, it } from "vitest";
import {
  classifyReviewCategory,
  createReviewAnalysisSummary,
  createReviewRecord,
  reviewsToGameAnalysis
} from "./ReviewRecord";

describe("v2.9 professional review records", () => {
  it("classifies seven move-quality levels from mover score change", () => {
    expect(classifyReviewCategory(140)).toBe("best");
    expect(classifyReviewCategory(60)).toBe("excellent");
    expect(classifyReviewCategory(0)).toBe("good");
    expect(classifyReviewCategory(-80)).toBe("inaccuracy");
    expect(classifyReviewCategory(-200)).toBe("mistake");
    expect(classifyReviewCategory(-400)).toBe("blunder");
    expect(classifyReviewCategory(-700)).toBe("critical");
  });

  it("maps complete review details into GameRecord.analysis", () => {
    const review = createReviewRecord({
      gameId: "game-v29",
      moveNumber: 1,
      fen: "fen-before",
      userMove: "炮二平五",
      bestMove: "h7e7",
      bestMoveNotation: "炮二平五",
      evaluationBefore: 15,
      evaluationAfter: 20,
      explanation: "最佳着",
      severity: "best",
      category: "best",
      mover: "red",
      depth: 18,
      principalVariation: ["h7e7", "h2e2"],
      principalVariationNotation: ["炮二平五", "炮8平5"],
      thinkingTimeMs: 850,
      moveTimeMs: 3200
    });

    expect(reviewsToGameAnalysis([review])[0]).toMatchObject({
      moveNumber: 1,
      move: "炮二平五",
      bestMove: "h7e7",
      scoreBefore: 15,
      scoreAfter: 20,
      depth: 18,
      pv: ["h7e7", "h2e2"],
      category: "best"
    });
  });

  it("counts critical errors separately in the summary", () => {
    const review = createReviewRecord({
      gameId: "game-v29",
      moveNumber: 1,
      fen: "fen-before",
      userMove: "车一平二",
      bestMove: "a9a8",
      evaluationBefore: 300,
      evaluationAfter: -400,
      explanation: "致命错误",
      severity: "blunder",
      category: "critical"
    });

    const summary = createReviewAnalysisSummary([review]);
    expect(summary.critical).toBe(1);
    expect(summary.blunder).toBe(0);
    expect(summary.issueCount).toBe(1);
  });
});
