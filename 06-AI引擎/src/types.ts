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
  from: Position;
  to: Position;
  piece: Piece;
  captured: Piece | null;
  timestamp: number;
  previousSideToMove: Color;
  previousMoveNumber: number;
  fenBefore?: string;
  fenAfter?: string;
}

export interface GameState {
  sideToMove: Color;
  moveNumber: number;
}

export interface BoardCell {
  position: Position;
  piece: Piece | null;
}

export interface BoardState {
  currentPlayer: Color;
  moveNumber: number;
  fen: string;
  board: BoardCell[][];
  history: MoveRecord[];
  inCheck: {
    red: boolean;
    black: boolean;
  };
  gameOver: boolean;
  winner: Color | null;
}
