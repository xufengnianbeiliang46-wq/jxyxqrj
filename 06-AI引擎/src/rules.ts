import type { Board } from "./board.js";
import { getPseudoMovesForPiece } from "./pieces.js";
import type { Color, Move } from "./types.js";
import { oppositeColor, samePosition } from "./utils.js";

export function isInCheck(board: Board, color: Color): boolean {
  const kingPosition = board.findKing(color);

  if (!kingPosition) {
    return false;
  }

  if (areKingsFacing(board)) {
    return true;
  }

  return board.getPieces(oppositeColor(color)).some(({ piece, position }) =>
    getPseudoMovesForPiece(board, piece, position).some((move) => samePosition(move.to, kingPosition))
  );
}

export function isMoveLeavingKingInCheck(board: Board, move: Move, color: Color): boolean {
  const record = board.applyMove(move);
  const checked = isInCheck(board, color);
  board.undoMove(record);
  return checked;
}

export function isCheckmate(board: Board, color: Color): boolean {
  if (!isInCheck(board, color)) {
    return false;
  }

  for (const { piece, position } of board.getPieces(color)) {
    for (const move of getPseudoMovesForPiece(board, piece, position)) {
      if (!isMoveLeavingKingInCheck(board, move, color)) {
        return false;
      }
    }
  }

  return true;
}

export function areKingsFacing(board: Board): boolean {
  const redKing = board.findKing("red");
  const blackKing = board.findKing("black");

  if (!redKing || !blackKing || redKing.x !== blackKing.x) {
    return false;
  }

  const startY = Math.min(redKing.y, blackKing.y) + 1;
  const endY = Math.max(redKing.y, blackKing.y);

  for (let y = startY; y < endY; y += 1) {
    if (board.getPiece({ x: redKing.x, y })) {
      return false;
    }
  }

  return true;
}
