export { Board } from "./board.js";
export type { Square } from "./board.js";
export { XiangqiEngine } from "./engine.js";
export type { EngineOptions } from "./engine.js";
export { serializeFEN, loadFEN } from "./fen.js";
export { executeMove, generateLegalMoves, isLegalMove, undoMove } from "./move.js";
export {
  Advisor,
  Bishop,
  Cannon,
  King,
  Knight,
  Pawn,
  Rook,
  getPieceRule,
  getPseudoMovesForPiece
} from "./pieces.js";
export { areKingsFacing, isCheckmate, isInCheck, isMoveLeavingKingInCheck } from "./rules.js";
export type { BoardCell, BoardState, Color, GameState, Move, MoveRecord, Piece, PieceType, Position } from "./types.js";
