import { describe, expect, it } from "vitest";
import { XiangQiEngineAdapter } from "./XiangQiEngineAdapter";

describe("XiangQiEngineAdapter", () => {
  it("prevents knight moves when the horse leg is blocked", () => {
    const adapter = new XiangQiEngineAdapter("9/9/9/4P4/4N4/9/9/9/9/9 r - - 0 1");
    const moves = adapter.getLegalMoves({ x: 4, y: 4 });

    expect(hasTarget(moves, 3, 2)).toBe(false);
    expect(hasTarget(moves, 5, 2)).toBe(false);
    expect(hasTarget(moves, 6, 3)).toBe(true);
  });

  it("requires a screen for cannon capture", () => {
    const withScreen = new XiangQiEngineAdapter("4r4/9/4P4/9/4C4/9/9/9/9/9 r - - 0 1");
    const withoutScreen = new XiangQiEngineAdapter("4r4/9/9/9/4C4/9/9/9/9/9 r - - 0 1");

    expect(hasTarget(withScreen.getLegalMoves({ x: 4, y: 4 }), 4, 0)).toBe(true);
    expect(hasTarget(withoutScreen.getLegalMoves({ x: 4, y: 4 }), 4, 0)).toBe(false);
  });

  it("prevents bishops from crossing the river", () => {
    const adapter = new XiangQiEngineAdapter("9/9/9/9/9/9/4B4/9/9/9 r - - 0 1");
    const moves = adapter.getLegalMoves({ x: 4, y: 6 });

    expect(hasTarget(moves, 2, 8)).toBe(true);
    expect(hasTarget(moves, 6, 8)).toBe(true);
    expect(hasTarget(moves, 2, 4)).toBe(false);
    expect(hasTarget(moves, 6, 4)).toBe(false);
  });

  it("does not allow a move that exposes the king", () => {
    const adapter = new XiangQiEngineAdapter("4k4/9/9/9/9/9/4R4/9/9/4K4 r - - 0 1");
    const moves = adapter.getLegalMoves({ x: 4, y: 6 });

    expect(hasTarget(moves, 5, 6)).toBe(false);
  });

  it("updates board state, move record, and undo through the adapter", () => {
    const adapter = new XiangQiEngineAdapter();
    const before = adapter.getBoardState().fen;

    const result = adapter.makeMove({ x: 7, y: 7 }, { x: 4, y: 7 });

    expect(result.success).toBe(true);
    expect(result.record?.from).toEqual({ x: 7, y: 7 });
    expect(result.record?.to).toEqual({ x: 4, y: 7 });
    expect(result.state.history).toHaveLength(1);
    expect(result.state.currentPlayer).toBe("black");

    const undo = adapter.undoMove();

    expect(undo.success).toBe(true);
    expect(undo.state.fen).toBe(before);
    expect(undo.state.history).toHaveLength(0);
  });

  it("keeps board state FEN side-to-move synchronized with the current player", () => {
    const adapter = new XiangQiEngineAdapter();
    const redTurn = adapter.getBoardState();

    expect(redTurn.currentPlayer).toBe("red");
    expect(fenSide(redTurn.fen)).toBe("w");

    const blackTurn = adapter.makeMove({ x: 7, y: 7 }, { x: 4, y: 7 }).state;

    expect(blackTurn.currentPlayer).toBe("black");
    expect(fenSide(blackTurn.fen)).toBe("b");
  });
});

function hasTarget(moves: Array<{ to: { x: number; y: number } }>, x: number, y: number): boolean {
  return moves.some((move) => move.to.x === x && move.to.y === y);
}

function fenSide(fen: string): string {
  return fen.trim().split(/\s+/)[1];
}
