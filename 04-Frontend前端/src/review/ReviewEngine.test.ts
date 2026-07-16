import { describe, expect, it } from "vitest";
import type { EngineAdapter, EngineAnalysisRequest, EngineAnalysisResult } from "../ai/EngineAdapter";
import { XiangQiEngineAdapter, type MoveRecord, type Piece } from "../engine/XiangQiEngineAdapter";
import { createGameRecord, type GameRecord } from "../game/GameRecord";
import { ReviewEngine } from "./ReviewEngine";

describe("ReviewEngine", () => {
  it("generates review records for every game move", () => {
    const game = createPlayedGame();
    const reviews = new ReviewEngine().analyzeGame(game);

    expect(reviews).toHaveLength(2);
    expect(reviews[0]).toMatchObject({
      gameId: game.id,
      moveNumber: 1,
      userMove: "炮二平五",
      severity: "good"
    });
    expect(reviews[1].userMove).toBe("马8进7");
  });

  it("marks a move as a blunder when the moved piece is captured immediately", () => {
    const initialFen = new XiangQiEngineAdapter().getBoardState().fen;
    const redRook: Piece = { id: "red-rook-risk", color: "red", type: "rook" };
    const blackCannon: Piece = { id: "black-cannon", color: "black", type: "cannon" };
    const game = createGameRecord({
      redPlayerName: "红方",
      blackPlayerName: "黑方",
      initialFen,
      currentFen: initialFen,
      moves: [
        createMoveRecord(redRook, { x: 0, y: 9 }, { x: 0, y: 5 }, null, "red", initialFen),
        createMoveRecord(blackCannon, { x: 1, y: 2 }, { x: 0, y: 5 }, redRook, "black", initialFen)
      ],
      result: "ongoing",
      note: "复盘错误检测测试"
    });

    const reviews = new ReviewEngine().analyzeGame(game);

    expect(reviews[0].severity).toBe("blunder");
    expect(reviews[0].evaluationAfter).toBeLessThan(reviews[0].evaluationBefore);
    expect(reviews[0].explanation).toContain("规则模拟损失");
  });

  it("uses Pikafish adapter results when available", async () => {
    const game = createPlayedGame();
    const reviews = await new ReviewEngine(new FakeEngineAdapter()).analyzeGameWithAI(game);

    expect(reviews[0].bestMove).toBe("h2e2");
    expect(reviews[0].evaluationAfter).toBe(-220);
    expect(reviews[0].explanation).toContain("Pikafish");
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
      note: "复盘生成测试"
    }),
    id: "game-review"
  };
}

function createMoveRecord(
  piece: Piece,
  from: MoveRecord["from"],
  to: MoveRecord["to"],
  captured: Piece | null,
  previousSideToMove: MoveRecord["previousSideToMove"],
  fen: string
): MoveRecord {
  return {
    move: { from, to },
    from,
    to,
    piece,
    captured,
    timestamp: Date.now(),
    previousSideToMove,
    previousMoveNumber: 1,
    fenBefore: fen,
    fenAfter: fen
  };
}

class FakeEngineAdapter implements EngineAdapter {
  async analyze(request: EngineAnalysisRequest): Promise<EngineAnalysisResult> {
    return {
      fen: request.fen,
      bestMove: "h2e2",
      evaluation: "-2.20",
      score: {
        type: "cp",
        value: -220,
        display: "-2.20"
      },
      depth: request.depth ?? null,
      nodes: 1000,
      nps: 5000,
      hashfull: 25,
      thinkingTimeMs: 15,
      principalVariation: ["h2e2", "h9g7"],
      variations: [
        {
          rank: 1,
          depth: request.depth ?? null,
          score: {
            type: "cp",
            value: -220,
            display: "-2.20"
          },
          nodes: 1000,
          nps: 5000,
          hashfull: 25,
          moves: ["h2e2", "h9g7"]
        }
      ],
      source: "pikafish",
      rawLines: []
    };
  }

  getBestMove(): string | null {
    return "h2e2";
  }

  getEvaluation(): string | null {
    return "-2.20";
  }
}
