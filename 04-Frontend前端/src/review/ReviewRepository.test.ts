import { describe, expect, it } from "vitest";
import { MemoryGameStorage } from "../game/GameRepository";
import type { GameRecord } from "../game/GameRecord";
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

  it("persists full review sessions with game, reviews and analysis summary", () => {
    const repository = new ReviewRepository(new MemoryGameStorage());
    const game = createGame("game-session");
    const reviews = [
      createReviewRecord({
        gameId: game.id,
        moveNumber: 1,
        fen: "fen-1",
        userMove: "炮二平五",
        bestMove: "炮二平五",
        evaluationBefore: 0,
        evaluationAfter: 140,
        explanation: "最佳",
        severity: "best"
      }),
      createReviewRecord({
        gameId: game.id,
        moveNumber: 2,
        fen: "fen-2",
        userMove: "马8进7",
        bestMove: "炮八平五",
        evaluationBefore: 140,
        evaluationAfter: 500,
        explanation: "严重失误",
        severity: "blunder"
      })
    ];

    const session = repository.saveReviewSession(game, reviews, {
      engineName: "Pikafish",
      depth: 18
    });

    expect(session.analysisSummary).toMatchObject({
      totalMoves: 2,
      best: 1,
      blunder: 1,
      issueCount: 1,
      engineName: "Pikafish",
      depth: 18
    });
    expect(repository.loadReviewSession(game.id)?.reviews).toHaveLength(2);
    expect(repository.listReviewSessions()).toHaveLength(1);
    expect(repository.listReviews().map((review) => review.id)).toEqual(reviews.map((review) => review.id));
  });

  it("deletes review sessions and their stored review records", () => {
    const repository = new ReviewRepository(new MemoryGameStorage());
    const game = createGame("game-delete");
    const review = createReviewRecord({
      gameId: game.id,
      moveNumber: 1,
      fen: "fen-1",
      userMove: "炮二平五",
      bestMove: "炮二平五",
      evaluationBefore: 0,
      evaluationAfter: 20,
      explanation: "正常",
      severity: "good"
    });
    const session = repository.saveReviewSession(game, [review]);

    repository.deleteReviewSession(session.id);

    expect(repository.loadReviewSession(game.id)).toBeNull();
    expect(repository.loadReview(game.id)).toEqual([]);
  });
});

function createGame(id: string): GameRecord {
  return {
    id,
    createdAt: "2026-07-16T00:00:00.000Z",
    redPlayerName: "红方",
    blackPlayerName: "黑方",
    currentFen: "fen-current",
    initialFen: "fen-initial",
    moves: [],
    result: "ongoing",
    note: "复盘会话测试"
  };
}
