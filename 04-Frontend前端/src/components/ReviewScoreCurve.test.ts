import { describe, expect, it } from "vitest";
import { createReviewRecord } from "../review/ReviewRecord";
import { createEvaluationCurveModel, createEvaluationCurvePoints } from "./ReviewScoreCurve";

describe("ReviewScoreCurve helpers", () => {
  const reviews = [
    createReviewRecord({
      gameId: "game-curve",
      moveNumber: 2,
      fen: "fen-2",
      userMove: "马8进7",
      bestMove: "车九平八",
      evaluationBefore: 100,
      evaluationAfter: -200,
      explanation: "错着",
      severity: "mistake"
    }),
    createReviewRecord({
      gameId: "game-curve",
      moveNumber: 1,
      fen: "fen-1",
      userMove: "炮二平五",
      bestMove: "炮二平五",
      evaluationBefore: 0,
      evaluationAfter: 100,
      explanation: "最佳",
      severity: "best"
    })
  ];

  it("creates ordered curve points from review evaluations", () => {
    const model = createEvaluationCurveModel(reviews);

    expect(model?.points.map((point) => point.moveNumber)).toEqual([1, 2]);
    expect(model?.points[0]).toMatchObject({ evaluation: 100, category: "best", x: 0 });
    expect(model?.points[1]).toMatchObject({ evaluation: -200, category: "mistake", x: 100 });
    expect(model?.segments).toEqual([
      expect.objectContaining({ advantage: "black" })
    ]);
    expect(createEvaluationCurvePoints(reviews)).toBe(model?.polyline);
  });

  it("returns null for empty review timelines", () => {
    expect(createEvaluationCurveModel([])).toBeNull();
    expect(createEvaluationCurvePoints([])).toBeNull();
  });
});
