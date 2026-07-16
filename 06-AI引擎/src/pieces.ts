import type { Board } from "./board.js";
import type { Color, Move, Piece, Position } from "./types.js";
import { hasCrossedRiver, isInsideBoard, isInsidePalace, isOwnSideOfRiver } from "./utils.js";

export interface PieceRule {
  getMoves(board: Board, piece: Piece, from: Position): Move[];
}

export class King implements PieceRule {
  getMoves(board: Board, piece: Piece, from: Position): Move[] {
    const moves = orthogonalSteps()
      .map((delta) => ({ x: from.x + delta.x, y: from.y + delta.y }))
      .filter((to) => isInsidePalace(to, piece.color))
      .filter((to) => canLand(board, piece.color, to))
      .map((to) => ({ from, to }));

    const flyingTarget = findFlyingKingTarget(board, piece.color, from);
    if (flyingTarget) {
      moves.push({ from, to: flyingTarget });
    }

    return moves;
  }
}

export class Advisor implements PieceRule {
  getMoves(board: Board, piece: Piece, from: Position): Move[] {
    return diagonalSteps(1)
      .map((delta) => ({ x: from.x + delta.x, y: from.y + delta.y }))
      .filter((to) => isInsidePalace(to, piece.color))
      .filter((to) => canLand(board, piece.color, to))
      .map((to) => ({ from, to }));
  }
}

export class Bishop implements PieceRule {
  getMoves(board: Board, piece: Piece, from: Position): Move[] {
    return diagonalSteps(2)
      .map((delta) => ({
        to: { x: from.x + delta.x, y: from.y + delta.y },
        eye: { x: from.x + delta.x / 2, y: from.y + delta.y / 2 }
      }))
      .filter(({ to }) => isInsideBoard(to))
      .filter(({ to }) => isOwnSideOfRiver(to, piece.color))
      .filter(({ eye }) => board.isEmpty(eye))
      .filter(({ to }) => canLand(board, piece.color, to))
      .map(({ to }) => ({ from, to }));
  }
}

export class Knight implements PieceRule {
  getMoves(board: Board, piece: Piece, from: Position): Move[] {
    const candidates = [
      { dx: 1, dy: 2, leg: { x: from.x, y: from.y + 1 } },
      { dx: -1, dy: 2, leg: { x: from.x, y: from.y + 1 } },
      { dx: 1, dy: -2, leg: { x: from.x, y: from.y - 1 } },
      { dx: -1, dy: -2, leg: { x: from.x, y: from.y - 1 } },
      { dx: 2, dy: 1, leg: { x: from.x + 1, y: from.y } },
      { dx: 2, dy: -1, leg: { x: from.x + 1, y: from.y } },
      { dx: -2, dy: 1, leg: { x: from.x - 1, y: from.y } },
      { dx: -2, dy: -1, leg: { x: from.x - 1, y: from.y } }
    ];

    return candidates
      .map((candidate) => ({
        to: { x: from.x + candidate.dx, y: from.y + candidate.dy },
        leg: candidate.leg
      }))
      .filter(({ to, leg }) => isInsideBoard(to) && isInsideBoard(leg))
      .filter(({ leg }) => board.isEmpty(leg))
      .filter(({ to }) => canLand(board, piece.color, to))
      .map(({ to }) => ({ from, to }));
  }
}

export class Rook implements PieceRule {
  getMoves(board: Board, piece: Piece, from: Position): Move[] {
    return rayMoves(board, piece.color, from, false);
  }
}

export class Cannon implements PieceRule {
  getMoves(board: Board, piece: Piece, from: Position): Move[] {
    return rayMoves(board, piece.color, from, true);
  }
}

export class Pawn implements PieceRule {
  getMoves(board: Board, piece: Piece, from: Position): Move[] {
    const forward = piece.color === "red" ? -1 : 1;
    const deltas = [{ x: 0, y: forward }];

    if (hasCrossedRiver(from, piece.color)) {
      deltas.push({ x: 1, y: 0 }, { x: -1, y: 0 });
    }

    return deltas
      .map((delta) => ({ x: from.x + delta.x, y: from.y + delta.y }))
      .filter(isInsideBoard)
      .filter((to) => canLand(board, piece.color, to))
      .map((to) => ({ from, to }));
  }
}

export function getPseudoMovesForPiece(board: Board, piece: Piece, from: Position): Move[] {
  return getPieceRule(piece).getMoves(board, piece, from);
}

export function getPieceRule(piece: Piece): PieceRule {
  switch (piece.type) {
    case "king":
      return new King();
    case "advisor":
      return new Advisor();
    case "bishop":
      return new Bishop();
    case "knight":
      return new Knight();
    case "rook":
      return new Rook();
    case "cannon":
      return new Cannon();
    case "pawn":
      return new Pawn();
  }
}

function canLand(board: Board, color: Color, to: Position): boolean {
  const target = board.getPiece(to);
  return !target || target.color !== color;
}

function rayMoves(board: Board, color: Color, from: Position, cannon: boolean): Move[] {
  const moves: Move[] = [];

  for (const direction of orthogonalSteps()) {
    let position = { x: from.x + direction.x, y: from.y + direction.y };
    let hasScreen = false;

    while (isInsideBoard(position)) {
      const target = board.getPiece(position);

      if (!cannon) {
        if (!target) {
          moves.push({ from, to: { ...position } });
        } else {
          if (target.color !== color) {
            moves.push({ from, to: { ...position } });
          }
          break;
        }
      } else if (!hasScreen) {
        if (!target) {
          moves.push({ from, to: { ...position } });
        } else {
          hasScreen = true;
        }
      } else if (target) {
        if (target.color !== color) {
          moves.push({ from, to: { ...position } });
        }
        break;
      }

      position = { x: position.x + direction.x, y: position.y + direction.y };
    }
  }

  return moves;
}

function findFlyingKingTarget(board: Board, color: Color, from: Position): Position | null {
  const direction = color === "red" ? -1 : 1;
  let position = { x: from.x, y: from.y + direction };

  while (isInsideBoard(position)) {
    const target = board.getPiece(position);

    if (target) {
      return target.type === "king" && target.color !== color ? { ...position } : null;
    }

    position = { x: position.x, y: position.y + direction };
  }

  return null;
}

function orthogonalSteps() {
  return [
    { x: 0, y: -1 },
    { x: 0, y: 1 },
    { x: -1, y: 0 },
    { x: 1, y: 0 }
  ];
}

function diagonalSteps(distance: number) {
  return [
    { x: distance, y: distance },
    { x: distance, y: -distance },
    { x: -distance, y: distance },
    { x: -distance, y: -distance }
  ];
}
