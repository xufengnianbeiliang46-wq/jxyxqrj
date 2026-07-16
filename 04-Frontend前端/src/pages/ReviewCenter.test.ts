import { describe, expect, it } from "vitest";
import { createReviewRecord } from "../review/ReviewRecord";
import { batchStatusLabel, filterReviewsByGame, formatEvaluationChange, reviewSeverityLabel } from "./ReviewCenter";

describe("ReviewCenter helpers", () => {
  const reviews = [
    createReviewRecord({
      gameId: "game-b",
      moveNumber: 1,
      fen: "fen-b",
      userMove: "相三进五",
      bestMove: "相三进五",
      evaluationBefore: 0,
      evaluationAfter: 5,
      explanation: "正常",
      severity: "good"
    }),
    createReviewRecord({
      gameId: "game-a",
      moveNumber: 2,
      fen: "fen-a2",
      userMove: "马8进7",
      bestMove: "优先保子",
      evaluationBefore: 12,
      evaluationAfter: -240,
      explanation: "错着",
      severity: "mistake"
    }),
    createReviewRecord({
      gameId: "game-a",
      moveNumber: 1,
      fen: "fen-a1",
      userMove: "炮二平五",
      bestMove: "炮二平五",
      evaluationBefore: 0,
      evaluationAfter: 12,
      explanation: "正常",
      severity: "good"
    })
  ];

  it("filters and sorts a review timeline by move number", () => {
    expect(filterReviewsByGame(reviews, "game-a").map((review) => review.moveNumber)).toEqual([1, 2]);
  });

  it("formats severity labels and evaluation changes", () => {
    expect(reviewSeverityLabel("blunder")).toBe("严重失误");
    expect(reviewSeverityLabel("mistake")).toBe("错着");
    expect(formatEvaluationChange(reviews[1])).toBe("12 → -240 (-252)");
  });

  it("formats batch analysis task statuses", () => {
    expect(batchStatusLabel("idle")).toBe("等待");
    expect(batchStatusLabel("running")).toBe("分析中");
    expect(batchStatusLabel("paused")).toBe("已暂停");
    expect(batchStatusLabel("cancelled")).toBe("已取消");
    expect(batchStatusLabel("completed")).toBe("完成");
    expect(batchStatusLabel("failed")).toBe("错误");
  });
});
