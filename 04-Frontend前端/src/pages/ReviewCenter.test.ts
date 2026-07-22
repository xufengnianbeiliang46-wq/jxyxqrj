import { describe, expect, it } from "vitest";
import { XiangQiEngineAdapter } from "../engine/XiangQiEngineAdapter";
import type { GameRecord } from "../game/GameRecord";
import { createReviewRecord } from "../review/ReviewRecord";
import {
  batchStatusLabel,
  createVariationBoardState,
  createEvaluationCurvePoints,
  filterReviewsByGame,
  formatEvaluationChange,
  formatMoveDuration,
  mergeReviewGames,
  reviewCategoryLabel,
  reviewSeverityLabel
} from "./ReviewCenter";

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
    expect(reviewSeverityLabel("best")).toBe("最佳");
    expect(reviewSeverityLabel("excellent")).toBe("优秀");
    expect(reviewSeverityLabel("blunder")).toBe("严重失误");
    expect(reviewSeverityLabel("mistake")).toBe("错着");
    expect(reviewCategoryLabel("critical")).toBe("致命错误");
    expect(formatEvaluationChange(reviews[1])).toBe("12 → -240 (-252)");
    expect(formatMoveDuration(3500)).toBe("3.5s");
  });

  it("creates a compact evaluation curve from review scores", () => {
    expect(createEvaluationCurvePoints(filterReviewsByGame(reviews, "game-a"))).toBe("0,4 100,40");
    expect(createEvaluationCurvePoints([])).toBeNull();
  });

  it("merges saved games with review session games", () => {
    const savedGame = createGame("game-a", "2026-07-16T00:00:00.000Z");
    const sessionGame = createGame("game-c", "2026-07-17T00:00:00.000Z");
    const merged = mergeReviewGames([savedGame], [
      {
        id: "review-session-game-c",
        game: sessionGame,
        reviews: [],
        analysisSummary: {
          totalMoves: 0,
          best: 0,
          excellent: 0,
          good: 0,
          inaccuracy: 0,
          mistake: 0,
          blunder: 0,
          issueCount: 0,
          averageLoss: 0,
          startEvaluation: 0,
          finalEvaluation: 0,
          biggestSwing: 0,
          engineName: "Pikafish",
          depth: 18,
          createdAt: "2026-07-17T00:00:00.000Z"
        },
        createdAt: "2026-07-17T00:00:00.000Z",
        updatedAt: "2026-07-17T00:00:00.000Z"
      }
    ]);

    expect(merged.map((game) => game.id)).toEqual(["game-c", "game-a"]);
  });

  it("formats batch analysis task statuses", () => {
    expect(batchStatusLabel("idle")).toBe("等待");
    expect(batchStatusLabel("running")).toBe("分析中");
    expect(batchStatusLabel("paused")).toBe("已暂停");
    expect(batchStatusLabel("cancelled")).toBe("已取消");
    expect(batchStatusLabel("completed")).toBe("完成");
    expect(batchStatusLabel("failed")).toBe("错误");
  });

  it("plays a principal variation from the selected pre-move FEN", () => {
    const fen = new XiangQiEngineAdapter().getBoardState().fen;
    const state = createVariationBoardState(fen, ["h2e2", "h7e7"], 2);

    expect(state?.history).toHaveLength(2);
    expect(state?.history[0].from).toEqual({ x: 7, y: 7 });
    expect(state?.history[1].from).toEqual({ x: 7, y: 2 });
  });
});

function createGame(id: string, createdAt: string): GameRecord {
  return {
    id,
    createdAt,
    redPlayerName: "红方",
    blackPlayerName: "黑方",
    currentFen: "fen-current",
    initialFen: "fen-initial",
    moves: [],
    result: "ongoing",
    note: "页面测试"
  };
}
