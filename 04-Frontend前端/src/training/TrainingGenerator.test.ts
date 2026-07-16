import { describe, expect, it } from "vitest";
import { XiangQiEngineAdapter } from "../engine/XiangQiEngineAdapter";
import { createGameRecord, type GameRecord } from "../game/GameRecord";
import { createOpeningRecord } from "../opening/OpeningBook";
import { createReviewRecord } from "../review/ReviewRecord";
import { TrainingGenerator, validateTrainingMove } from "./TrainingGenerator";

describe("TrainingGenerator", () => {
  it("generates opening choice tasks from opening records", () => {
    const opening = createOpeningRecord({
      name: "中炮开局",
      moves: ["炮二平五", "马8进7"],
      fen: "fen-opening",
      tags: ["中炮"],
      usageCount: 6,
      winRate: 72
    });

    const tasks = TrainingGenerator.generateFromOpenings([opening]);

    expect(tasks).toHaveLength(1);
    expect(tasks[0]).toMatchObject({
      type: "opening",
      title: "开局识别：中炮开局",
      fen: "fen-opening",
      bestMove: "炮二平五",
      answer: "中炮开局",
      difficulty: "easy",
      sourceId: opening.id
    });
  });

  it("generates review tasks from game records", () => {
    const game = createPlayedGame();
    const tasks = TrainingGenerator.generateFromGames([game]);

    expect(tasks).toHaveLength(1);
    expect(tasks[0].type).toBe("review");
    expect(tasks[0].title).toContain("复盘训练");
    expect(tasks[0].bestMove).toBe("马8进7");
    expect(tasks[0].answer).toBe("马8进7");
    expect(tasks[0].moves).toEqual(["炮二平五"]);
  });

  it("deduplicates generated tasks by stable id", () => {
    const game = createPlayedGame();
    const tasks = TrainingGenerator.generateTasks({ openings: [], games: [game, game] });

    expect(tasks).toHaveLength(1);
  });

  it("generates hidden-answer mistake tasks from review records", () => {
    const review = createReviewRecord({
      gameId: "game-review",
      moveNumber: 8,
      fen: "fen-review",
      userMove: "车一平二",
      bestMove: "炮八平五",
      evaluationBefore: 20,
      evaluationAfter: -360,
      explanation: "严重失误",
      severity: "blunder"
    });

    const tasks = TrainingGenerator.generateFromReviews([review]);

    expect(tasks).toHaveLength(1);
    expect(tasks[0]).toMatchObject({
      type: "mistake",
      title: "错题训练：第 8 步 严重失误",
      fen: "fen-review",
      bestMove: "炮八平五",
      answer: "炮八平五",
      difficulty: "hard",
      sourceId: review.id,
      targetMoveNumber: 8,
      originalMove: "车一平二",
      scoreGap: 380,
      hiddenAnswer: true
    });
    expect(validateTrainingMove(tasks[0], "炮八平五")).toBe(true);
    expect(validateTrainingMove(tasks[0], "车一平二")).toBe(false);
  });
});

function createPlayedGame(): GameRecord {
  const engine = new XiangQiEngineAdapter();
  const initialFen = engine.getBoardState().fen;

  engine.makeMove({ x: 7, y: 7 }, { x: 4, y: 7 });
  const result = engine.makeMove({ x: 7, y: 0 }, { x: 6, y: 2 });

  return {
    ...createGameRecord({
      redPlayerName: "红方",
      blackPlayerName: "黑方",
      initialFen,
      currentFen: result.state.fen,
      moves: result.state.history,
      result: "ongoing",
      note: "训练生成测试"
    }),
    id: "game-training",
    createdAt: "2026-07-16T08:00:00.000Z"
  };
}
