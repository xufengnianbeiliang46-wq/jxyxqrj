import { describe, expect, it } from "vitest";
import type { GameRecord } from "../game/GameRecord";
import { createReviewRecord } from "../review/ReviewRecord";
import { formatResultLabel, selectKeyReviews } from "./ReviewReport";

describe("ReviewReport helpers", () => {
  it("selects blunders and mistakes as report key nodes", () => {
    const game = createGame();
    const reviews = [
      createReviewRecord({
        gameId: game.id,
        moveNumber: 1,
        fen: "fen-1",
        userMove: "炮二平五",
        bestMove: "炮二平五",
        evaluationBefore: 0,
        evaluationAfter: 40,
        explanation: "正常",
        severity: "good"
      }),
      createReviewRecord({
        gameId: game.id,
        moveNumber: 2,
        fen: "fen-2",
        userMove: "马8进7",
        bestMove: "车九平八",
        evaluationBefore: 40,
        evaluationAfter: -180,
        explanation: "错着",
        severity: "mistake"
      }),
      createReviewRecord({
        gameId: game.id,
        moveNumber: 3,
        fen: "fen-3",
        userMove: "车一平二",
        bestMove: "炮八平五",
        evaluationBefore: -180,
        evaluationAfter: -520,
        explanation: "严重失误",
        severity: "blunder"
      })
    ];

    expect(selectKeyReviews(reviews).map((review) => review.moveNumber)).toEqual([2, 3]);
  });

  it("falls back to inaccuracy nodes when no severe issue exists", () => {
    const game = createGame();
    const reviews = [
      createReviewRecord({
        gameId: game.id,
        moveNumber: 1,
        fen: "fen-1",
        userMove: "炮二平五",
        bestMove: "炮二平五",
        evaluationBefore: 0,
        evaluationAfter: 40,
        explanation: "正常",
        severity: "good"
      }),
      createReviewRecord({
        gameId: game.id,
        moveNumber: 2,
        fen: "fen-2",
        userMove: "相三进五",
        bestMove: "马二进三",
        evaluationBefore: 40,
        evaluationAfter: -10,
        explanation: "疑问手",
        severity: "inaccuracy"
      })
    ];

    expect(selectKeyReviews(reviews).map((review) => review.moveNumber)).toEqual([2]);
  });

  it("formats game results for report headers", () => {
    expect(formatResultLabel("red-win")).toBe("红胜");
    expect(formatResultLabel("black-win")).toBe("黑胜");
    expect(formatResultLabel("draw")).toBe("和棋");
    expect(formatResultLabel("ongoing")).toBe("进行中");
  });
});

function createGame(): GameRecord {
  return {
    id: "game-report",
    createdAt: "2026-07-16T00:00:00.000Z",
    redPlayerName: "红方",
    blackPlayerName: "黑方",
    currentFen: "fen-current",
    initialFen: "fen-initial",
    moves: [],
    result: "ongoing",
    note: "报告测试"
  };
}
