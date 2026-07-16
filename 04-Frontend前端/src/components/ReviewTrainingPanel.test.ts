import { describe, expect, it } from "vitest";
import { createReviewRecord } from "../review/ReviewRecord";
import { createTrainingChoices, evaluateReviewTrainingAnswer } from "./ReviewTrainingPanel";

describe("ReviewTrainingPanel helpers", () => {
  const review = createReviewRecord({
    gameId: "game-training",
    moveNumber: 6,
    fen: "fen",
    userMove: "马8进7",
    bestMove: "车九平八",
    evaluationBefore: 120,
    evaluationAfter: -180,
    explanation: "错着",
    severity: "mistake"
  });

  it("hides the answer behind choices before evaluation", () => {
    expect(createTrainingChoices(review)).toContain("车九平八");
    expect(createTrainingChoices(review)).toContain("马8进7");
    expect(createTrainingChoices(null)).toEqual([]);
  });

  it("evaluates a user's retry against the AI best move", () => {
    expect(evaluateReviewTrainingAnswer(review, "车九平八")).toMatchObject({
      correct: true,
      originalMove: "马8进7",
      bestMove: "车九平八",
      scoreGap: 300
    });
    expect(evaluateReviewTrainingAnswer(review, "马8进7")).toMatchObject({
      correct: false,
      scoreGap: 300
    });
  });
});
