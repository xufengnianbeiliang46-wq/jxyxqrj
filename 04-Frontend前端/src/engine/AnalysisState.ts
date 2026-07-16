import type { Color, Move, Piece } from "./XiangQiEngineAdapter";

export interface PieceCounts {
  red: number;
  black: number;
}

export interface PrincipalVariationLine {
  rank: number;
  moves: Move[];
  source: "rules-engine" | "pikafish";
}

export interface AnalysisState {
  currentPlayer: Color;
  pieceCounts: PieceCounts;
  moveCount: number;
  isCheck: boolean;
  checkedPlayer: Color | null;
  isGameOver: boolean;
  winner: Color | null;
  evaluation: string | null;
  bestMove: Move | null;
  depth: number | null;
  thinkingTime: string | null;
  principalVariation: PrincipalVariationLine[];
  statusText: string;
  source: "rules-engine" | "pikafish-pending";
  lastMovePiece: Piece | null;
}
