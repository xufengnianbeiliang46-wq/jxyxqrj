import type { EngineAnalysisResult } from "../ai/EngineAdapter";
import type { Color, MoveRecord } from "../engine/XiangQiEngineAdapter";

export type GameResult = "ongoing" | "red-win" | "black-win" | "draw";

export type GameAnalysisCategory =
  | "best"
  | "excellent"
  | "good"
  | "inaccuracy"
  | "mistake"
  | "blunder"
  | "critical";

export interface GameAILevel {
  label: string;
  depth: number;
  moveTimeMs: number;
  threads: number;
  hash: number;
  multiPV: number;
}

export interface GameMoveAnalysis {
  moveNumber: number;
  moveNotation: string;
  fen: string;
  evaluation: string | null;
  scoreValue: number | null;
  bestMove: string | null;
  depth: number | null;
  nodes: number | null;
  nps: number | null;
  hashfull: number | null;
  thinkingTimeMs: number;
  principalVariation: string[];
  variations: EngineAnalysisResult["variations"];
  createdAt: string;
}

export interface GameReviewAnalysis {
  moveNumber: number;
  move: string;
  bestMove: string;
  bestMoveNotation: string;
  scoreBefore: number;
  scoreAfter: number;
  scoreChange: number;
  depth: number | null;
  pv: string[];
  pvNotation: string[];
  category: GameAnalysisCategory;
  thinkingTimeMs: number;
  moveTimeMs: number;
}

export interface GameRecord {
  id: string;
  createdAt: string;
  startedAt?: string;
  redPlayerName: string;
  blackPlayerName: string;
  playerSide?: Color;
  aiLevel?: GameAILevel;
  engineVersion?: string;
  currentFen: string;
  initialFen: string;
  moves: MoveRecord[];
  moveAnalyses?: GameMoveAnalysis[];
  analysis?: GameReviewAnalysis[];
  result: GameResult;
  note: string;
}

export interface CreateGameRecordInput {
  redPlayerName: string;
  blackPlayerName: string;
  currentFen: string;
  initialFen: string;
  moves: MoveRecord[];
  startedAt?: string;
  playerSide?: Color;
  aiLevel?: GameAILevel;
  engineVersion?: string;
  moveAnalyses?: GameMoveAnalysis[];
  analysis?: GameReviewAnalysis[];
  result?: GameResult;
  note?: string;
}

export function createGameRecord(input: CreateGameRecordInput): GameRecord {
  return {
    id: createGameId(),
    createdAt: new Date().toISOString(),
    startedAt: input.startedAt ?? new Date().toISOString(),
    redPlayerName: input.redPlayerName,
    blackPlayerName: input.blackPlayerName,
    playerSide: input.playerSide,
    aiLevel: input.aiLevel,
    engineVersion: input.engineVersion,
    currentFen: input.currentFen,
    initialFen: input.initialFen,
    moves: input.moves,
    moveAnalyses: input.moveAnalyses ?? [],
    analysis: input.analysis ?? [],
    result: input.result ?? "ongoing",
    note: input.note ?? ""
  };
}

export function createGameMoveAnalysis(input: {
  moveNumber: number;
  moveNotation: string;
  fen: string;
  analysis: EngineAnalysisResult;
}): GameMoveAnalysis {
  return {
    moveNumber: input.moveNumber,
    moveNotation: input.moveNotation,
    fen: input.fen,
    evaluation: input.analysis.evaluation,
    scoreValue: input.analysis.score?.type === "cp" ? input.analysis.score.value : null,
    bestMove: input.analysis.bestMove,
    depth: input.analysis.depth,
    nodes: input.analysis.nodes,
    nps: input.analysis.nps,
    hashfull: input.analysis.hashfull,
    thinkingTimeMs: input.analysis.thinkingTimeMs,
    principalVariation: input.analysis.principalVariation,
    variations: input.analysis.variations,
    createdAt: new Date().toISOString()
  };
}

function createGameId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }

  return `game-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}
