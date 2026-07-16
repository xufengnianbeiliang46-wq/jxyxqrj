export type PageKey =
  | "home"
  | "analysis"
  | "engine-setup"
  | "engine-test"
  | "review"
  | "review-report"
  | "library"
  | "history"
  | "openings"
  | "training"
  | "career-training"
  | "settings";

export type PieceSide = "red" | "black";

export interface BoardPoint {
  x: number;
  y: number;
}

export interface ChessPiece {
  id: string;
  code: string;
  name: string;
  side: PieceSide;
  start: BoardPoint;
  number: number;
}

export interface MoveRecord {
  id: string;
  index: number;
  notation: string;
  side: PieceSide;
  pieceId: string;
  from: BoardPoint;
  to: BoardPoint;
  evaluation: number;
  comment: string;
}

export interface AnalysisLine {
  rank: number;
  move: string;
  score: string;
  pv: string;
}

export interface AnalysisSnapshot {
  score: string;
  bestMove: string;
  depth: number;
  thinkingTime: string;
  engineStatus: string;
  pvLines: AnalysisLine[];
}
