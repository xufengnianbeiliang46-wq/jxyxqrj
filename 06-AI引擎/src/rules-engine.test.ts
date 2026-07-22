import { describe, expect, it } from "vitest";
import { Board } from "./board.js";
import { loadFEN, serializeFEN } from "./fen.js";
import { generateLegalMoves } from "./move.js";
import { getPseudoMovesForPiece } from "./pieces.js";
import { isInCheck } from "./rules.js";
import type { Piece, Position } from "./types.js";
import { samePosition } from "./utils.js";

describe("Chinese chess rules engine", () => {
  it("blocks knight movement when horse leg is occupied", () => {
    const board = Board.empty("red");
    const knight = piece("red", "knight", "r-n");

    board.setPiece({ x: 4, y: 4 }, knight);
    board.setPiece({ x: 4, y: 3 }, piece("red", "pawn", "r-block"));

    const moves = getPseudoMovesForPiece(board, knight, { x: 4, y: 4 });

    expect(hasMoveTo(moves, { x: 3, y: 2 })).toBe(false);
    expect(hasMoveTo(moves, { x: 5, y: 2 })).toBe(false);
    expect(hasMoveTo(moves, { x: 6, y: 3 })).toBe(true);
  });

  it("requires exactly one screen for cannon capture", () => {
    const board = Board.empty("red");
    const cannon = piece("red", "cannon", "r-c");

    board.setPiece({ x: 4, y: 4 }, cannon);
    board.setPiece({ x: 4, y: 2 }, piece("red", "pawn", "screen"));
    board.setPiece({ x: 4, y: 0 }, piece("black", "rook", "target"));

    const movesWithScreen = getPseudoMovesForPiece(board, cannon, { x: 4, y: 4 });
    expect(hasMoveTo(movesWithScreen, { x: 4, y: 0 })).toBe(true);

    board.setPiece({ x: 4, y: 2 }, null);
    const movesWithoutScreen = getPseudoMovesForPiece(board, cannon, { x: 4, y: 4 });
    expect(hasMoveTo(movesWithoutScreen, { x: 4, y: 0 })).toBe(false);
  });

  it("blocks bishop movement when elephant eye is occupied and prevents crossing river", () => {
    const board = Board.empty("red");
    const bishop = piece("red", "bishop", "r-b");

    board.setPiece({ x: 4, y: 6 }, bishop);
    board.setPiece({ x: 5, y: 5 }, piece("red", "pawn", "eye"));

    const moves = getPseudoMovesForPiece(board, bishop, { x: 4, y: 6 });

    expect(hasMoveTo(moves, { x: 6, y: 4 })).toBe(false);
    expect(hasMoveTo(moves, { x: 2, y: 8 })).toBe(true);
    expect(hasMoveTo(moves, { x: 2, y: 4 })).toBe(false);
    expect(hasMoveTo(moves, { x: 6, y: 2 })).toBe(false);
  });

  it("detects rook check and blocking piece removal of check", () => {
    const board = Board.empty("red");

    board.setPiece({ x: 4, y: 9 }, piece("red", "king", "r-k"));
    board.setPiece({ x: 4, y: 0 }, piece("black", "king", "b-k"));
    board.setPiece({ x: 4, y: 3 }, piece("black", "rook", "b-r"));

    expect(isInCheck(board, "red")).toBe(true);

    board.setPiece({ x: 4, y: 6 }, piece("red", "pawn", "r-block"));
    expect(isInCheck(board, "red")).toBe(false);
  });

  it("generates legal moves without leaving own king in check", () => {
    const board = Board.empty("red");

    board.setPiece({ x: 4, y: 9 }, piece("red", "king", "r-k"));
    board.setPiece({ x: 4, y: 0 }, piece("black", "king", "b-k"));
    board.setPiece({ x: 4, y: 6 }, piece("red", "rook", "r-r"));

    const moves = generateLegalMoves(board, "red");

    expect(moves.some((move) => samePosition(move.from, { x: 4, y: 6 }) && samePosition(move.to, { x: 5, y: 6 }))).toBe(
      false
    );
  });

  it("saves and loads board with FEN", () => {
    const board = Board.initial();
    const fen = serializeFEN(board);
    const loaded = loadFEN(fen);

    expect(serializeFEN(loaded)).toBe(fen);
  });

  it("serializes red as w and black as b in FEN side-to-move", () => {
    const board = Board.initial();

    expect(fenSide(serializeFEN(board))).toBe("w");

    board.applyMove({ from: { x: 7, y: 7 }, to: { x: 4, y: 7 } });

    expect(fenSide(serializeFEN(board))).toBe("b");
  });
});

function piece(color: Piece["color"], type: Piece["type"], id: string): Piece {
  return { color, type, id };
}

function hasMoveTo(moves: Array<{ to: Position }>, to: Position): boolean {
  return moves.some((move) => samePosition(move.to, to));
}

function fenSide(fen: string): string {
  return fen.trim().split(/\s+/)[1];
}
