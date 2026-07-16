import type { Color, Piece } from "./XiangQiEngineAdapter";

export interface PieceCounts {
  red: number;
  black: number;
}

export interface PrincipalVariationLine {
  rank: number;
  moves: string[];
  source: "rules-engine" | "pikafish";
  score?: string | null;
  depth?: number | null;
  nodes?: number | null;
  nps?: number | null;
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
  bestMove: string | null;
  depth: number | null;
  nodes: number | null;
  nps: number | null;
  hashUsage: string | null;
  thinkingTime: string | null;
  principalVariation: PrincipalVariationLine[];
  statusText: string;
  source: "rules-engine" | "pikafish-pending" | "pikafish";
  engineStatus: "idle" | "starting" | "calculating" | "completed" | "error";
  configuredDepth: number;
  engineThreads: number;
  engineHash: number;
  lastMovePiece: Piece | null;
}
