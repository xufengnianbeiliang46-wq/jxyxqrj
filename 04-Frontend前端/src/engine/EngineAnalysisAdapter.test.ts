import { describe, expect, it } from "vitest";
import { EngineAnalysisAdapter } from "./EngineAnalysisAdapter";
import { XiangQiEngineAdapter } from "./XiangQiEngineAdapter";

describe("EngineAnalysisAdapter", () => {
  it("updates analysis state after a board move", () => {
    const engine = new XiangQiEngineAdapter();
    const initial = EngineAnalysisAdapter.fromBoardState(engine.getBoardState());

    expect(initial.currentPlayer).toBe("red");
    expect(initial.moveCount).toBe(0);
    expect(initial.pieceCounts).toEqual({ red: 16, black: 16 });
    expect(initial.statusText).toBe("等待AI分析");

    const result = engine.makeMove({ x: 7, y: 7 }, { x: 4, y: 7 });
    const afterMove = EngineAnalysisAdapter.fromBoardState(result.state);

    expect(afterMove.currentPlayer).toBe("black");
    expect(afterMove.moveCount).toBe(1);
    expect(afterMove.lastMovePiece?.type).toBe("cannon");
    expect(afterMove.evaluation).toBeNull();
    expect(afterMove.bestMove).toBeNull();
  });

  it("reflects check state from rules engine", () => {
    const engine = new XiangQiEngineAdapter("4k4/9/9/9/9/4P4/9/9/9/4K3r r - - 0 1");
    const analysis = EngineAnalysisAdapter.fromBoardState(engine.getBoardState());

    expect(analysis.isCheck).toBe(true);
    expect(analysis.checkedPlayer).toBe("red");
  });

  it("updates move count after undo", () => {
    const engine = new XiangQiEngineAdapter();

    engine.makeMove({ x: 7, y: 7 }, { x: 4, y: 7 });
    engine.undoMove();

    const analysis = EngineAnalysisAdapter.fromBoardState(engine.getBoardState());

    expect(analysis.moveCount).toBe(0);
    expect(analysis.currentPlayer).toBe("red");
    expect(analysis.lastMovePiece).toBeNull();
  });

  it("converts UCI principal variations to Chinese notation", () => {
    const engine = new XiangQiEngineAdapter();
    const analysis = EngineAnalysisAdapter.fromBoardState(
      engine.getBoardState(),
      {
        fen: engine.getBoardState().fen,
        bestMove: "h2e2",
        evaluation: "+0.35",
        score: {
          type: "cp",
          value: 35,
          display: "+0.35"
        },
        depth: 10,
        nodes: 120000,
        nps: 600000,
        hashfull: 45,
        thinkingTimeMs: 10,
        principalVariation: ["h2e2"],
        variations: [
          {
            rank: 1,
            depth: 10,
            score: {
              type: "cp",
              value: 35,
              display: "+0.35"
            },
            nodes: 120000,
            nps: 600000,
            hashfull: 45,
            moves: ["h2e2"]
          }
        ],
        source: "pikafish",
        rawLines: []
      }
    );

    expect(analysis.principalVariation[0].moves).toEqual(["炮八平五"]);
    expect(analysis.bestMove).toBe("炮八平五");
  });
});
