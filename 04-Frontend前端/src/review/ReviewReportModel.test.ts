import { describe, expect, it } from "vitest";
import { createReviewRecord } from "./ReviewRecord";
import { calculateMoverLoss, createProfessionalReviewReport } from "./ReviewReportModel";

describe("ReviewReportModel", () => {
  const reviews = [
    createReviewRecord({
      gameId: "game-professional-report",
      moveNumber: 1,
      fen: "fen-0",
      userMove: "炮二平五",
      bestMove: "h7e7",
      bestMoveNotation: "炮二平五",
      evaluationBefore: 0,
      evaluationAfter: 10,
      explanation: "最佳着",
      severity: "best",
      category: "best",
      mover: "red"
    }),
    createReviewRecord({
      gameId: "game-professional-report",
      moveNumber: 2,
      fen: "fen-1",
      userMove: "马8进7",
      bestMove: "b2e2",
      bestMoveNotation: "炮8平5",
      evaluationBefore: 10,
      evaluationAfter: 260,
      explanation: "黑方损失",
      severity: "mistake",
      category: "mistake",
      mover: "black"
    }),
    createReviewRecord({
      gameId: "game-professional-report",
      moveNumber: 3,
      fen: "fen-2",
      userMove: "车一平二",
      bestMove: "a9a8",
      bestMoveNotation: "车九进一",
      evaluationBefore: 260,
      evaluationAfter: -400,
      explanation: "红方致命失误",
      severity: "blunder",
      category: "critical",
      mover: "red"
    })
  ];

  it("builds side scores and professional report highlights", () => {
    const report = createProfessionalReviewReport(reviews);

    expect(report.redScore).toBe(18);
    expect(report.blackScore).toBe(38);
    expect(report.overallScore).toBe(28);
    expect(report.biggestMistake?.moveNumber).toBe(3);
    expect(report.bestMove?.moveNumber).toBe(1);
    expect(report.turningPoints.map((review) => review.moveNumber)).toEqual([1, 2, 3]);
    expect(report.aiEvaluation).toContain("最大失误出现在第 3 步");
  });

  it("calculates loss from the actual mover perspective", () => {
    expect(calculateMoverLoss(reviews[0])).toBe(0);
    expect(calculateMoverLoss(reviews[1])).toBe(250);
    expect(calculateMoverLoss(reviews[2])).toBe(660);
  });

  it("does not label a lossless move as the biggest mistake", () => {
    const report = createProfessionalReviewReport([reviews[0]]);

    expect(report.biggestMistake).toBeNull();
    expect(report.aiEvaluation).toContain("未发现明显失误");
  });
});
