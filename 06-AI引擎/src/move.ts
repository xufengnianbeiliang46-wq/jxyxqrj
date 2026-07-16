import type { Board } from "./board.js";
import { getPseudoMovesForPiece } from "./pieces.js";
import { isMoveLeavingKingInCheck } from "./rules.js";
import type { Color, Move, MoveRecord } from "./types.js";
import { samePosition } from "./utils.js";

export function generateLegalMoves(board: Board, color: Color = board.sideToMove): Move[] {
  const moves: Move[] = [];

  for (const { piece, position } of board.getPieces(color)) {
    const pseudoMoves = getPseudoMovesForPiece(board, piece, position);

    for (const move of pseudoMoves) {
      if (isLegalMoveForColor(board, move, color)) {
        moves.push(move);
      }
    }
  }

  return moves;
}

export function isLegalMove(board: Board, move: Move): boolean {
  return isLegalMoveForColor(board, move, board.sideToMove);
}

export function executeMove(board: Board, move: Move): MoveRecord {
  if (!isLegalMove(board, move)) {
    throw new Error(`Illegal move: ${move.from.x},${move.from.y} -> ${move.to.x},${move.to.y}`);
  }

  return board.applyMove(move);
}

export function undoMove(board: Board, record?: MoveRecord): MoveRecord {
  return board.undoMove(record);
}

function isLegalMoveForColor(board: Board, move: Move, color: Color): boolean {
  const piece = board.getPiece(move.from);
  const target = board.getPiece(move.to);

  if (!piece || piece.color !== color || target?.color === color) {
    return false;
  }

  const pseudoMoves = getPseudoMovesForPiece(board, piece, move.from);

  if (!pseudoMoves.some((pseudoMove) => samePosition(pseudoMove.to, move.to))) {
    return false;
  }

  return !isMoveLeavingKingInCheck(board, move, color);
}
