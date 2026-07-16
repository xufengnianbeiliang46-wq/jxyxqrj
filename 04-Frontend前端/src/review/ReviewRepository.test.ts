import { describe, expect, it } from "vitest";
import { MemoryGameStorage } from "../game/GameRepository";
import { ReviewRepository } from "./ReviewRepository";
import { createReviewRecord } from "./ReviewRecord";

describe("ReviewRepository", () => {
  it("saves and loads review records for a game", () => {
    const repository = new ReviewRepository(new MemoryGameStorage());
    const review = createReviewRecord({
      gameId: "game-a",
      moveNumber: 1,
      fen: "fen-a",
      userMove: "炮二平五",
      bestMove: "炮二平五",
      evaluationBefore: 0,
      evaluationAfter: 12,
      explanation: "正常走法",
      severity: "good"
    });

    repository.saveReview(review);

    expect(repository.loadReview("game-a")).toEqual([review]);
    expect(repository.listReviews()).toEqual([review]);
  });

  it("sorts review timelines by game id and move number", () => {
    const repository = new ReviewRepository(new MemoryGameStorage());
    const moveTwo = createReviewRecord({
      gameId: "game-a",
      moveNumber: 2,
      fen: "fen-2",
      userMove: "马8进7",
      bestMove: "马8进7",
      evaluationBefore: 12,
      evaluationAfter: 0,
      explanation: "正常走法",
      severity: "good"
    });
    const moveOne = createReviewRecord({
      gameId: "game-a",
      moveNumber: 1,
      fen: "fen-1",
      userMove: "炮二平五",
      bestMove: "炮二平五",
      evaluationBefore: 0,
      evaluationAfter: 12,
      explanation: "正常走法",
      severity: "good"
    });

    repository.saveReview([moveTwo, moveOne]);

    expect(repository.loadReview("game-a").map((review) => review.moveNumber)).toEqual([1, 2]);
  });
});
