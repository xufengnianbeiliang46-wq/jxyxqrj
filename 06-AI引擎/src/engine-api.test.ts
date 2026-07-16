import { describe, expect, it } from "vitest";
import { Board } from "./board.js";
import { XiangqiEngine } from "./engine.js";
import type { Piece } from "./types.js";

describe("XiangqiEngine API", () => {
  it("returns legal moves for the selected current-player piece", () => {
    const engine = new XiangqiEngine();
    const moves = engine.getLegalMoves({ x: 7, y: 7 });

    expect(moves.some((move) => move.to.x === 4 && move.to.y === 7)).toBe(true);
    expect(engine.getLegalMoves({ x: 7, y: 2 })).toHaveLength(0);
  });

  it("makes and undoes a legal move while restoring FEN", () => {
    const engine = new XiangqiEngine();
    const before = engine.getFEN();

    const record = engine.makeMove({ from: { x: 7, y: 7 }, to: { x: 4, y: 7 } });

    expect(record.from).toEqual({ x: 7, y: 7 });
    expect(record.to).toEqual({ x: 4, y: 7 });
    expect(record.fenBefore).toBe(before);
    expect(record.fenAfter).toBe(engine.getFEN());
    expect(engine.getCurrentPlayer()).toBe("black");
    expect(engine.getBoardState().history).toHaveLength(1);

    const undone = engine.undoMove();

    expect(undone?.move).toEqual(record.move);
    expect(engine.getFEN()).toBe(before);
    expect(engine.getCurrentPlayer()).toBe("red");
    expect(engine.getBoardState().history).toHaveLength(0);
  });

  it("records captured piece and timestamp in move history", () => {
    const board = Board.empty("red");
    board.setPiece({ x: 4, y: 9 }, piece("red", "king", "r-k"));
    board.setPiece({ x: 4, y: 0 }, piece("black", "king", "b-k"));
    board.setPiece({ x: 4, y: 5 }, piece("red", "pawn", "screen"));
    board.setPiece({ x: 0, y: 9 }, piece("red", "rook", "r-r"));
    board.setPiece({ x: 0, y: 5 }, piece("black", "rook", "b-r"));

    const engine = new XiangqiEngine({ board });
    const record = engine.makeMove({ from: { x: 0, y: 9 }, to: { x: 0, y: 5 } });
    const state = engine.getBoardState();

    expect(record.captured?.id).toBe("b-r");
    expect(record.piece.id).toBe("r-r");
    expect(record.timestamp).toBeGreaterThan(0);
    expect(state.history[0].captured?.type).toBe("rook");
    expect(state.board[5][0].piece?.id).toBe("r-r");
  });
});

function piece(color: Piece["color"], type: Piece["type"], id: string): Piece {
  return { color, type, id };
}
