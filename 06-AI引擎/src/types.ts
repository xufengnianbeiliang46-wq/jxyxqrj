export type Color = "red" | "black";

export type PieceType = "king" | "advisor" | "bishop" | "knight" | "rook" | "cannon" | "pawn";

export interface Position {
  x: number;
  y: number;
}

export interface Piece {
  id: string;
  color: Color;
  type: PieceType;
}

export interface Move {
  from: Position;
  to: Position;
}

export interface MoveRecord {
  move: Move;
  piece: Piece;
  captured: Piece | null;
  previousSideToMove: Color;
  previousMoveNumber: number;
}

export interface GameState {
  sideToMove: Color;
  moveNumber: number;
}
