import type { MoveRecord } from "../engine/XiangQiEngineAdapter";

export type GameResult = "ongoing" | "red-win" | "black-win" | "draw";

export interface GameRecord {
  id: string;
  createdAt: string;
  redPlayerName: string;
  blackPlayerName: string;
  currentFen: string;
  initialFen: string;
  moves: MoveRecord[];
  result: GameResult;
  note: string;
}

export interface CreateGameRecordInput {
  redPlayerName: string;
  blackPlayerName: string;
  currentFen: string;
  initialFen: string;
  moves: MoveRecord[];
  result?: GameResult;
  note?: string;
}

export function createGameRecord(input: CreateGameRecordInput): GameRecord {
  return {
    id: createGameId(),
    createdAt: new Date().toISOString(),
    redPlayerName: input.redPlayerName,
    blackPlayerName: input.blackPlayerName,
    currentFen: input.currentFen,
    initialFen: input.initialFen,
    moves: input.moves,
    result: input.result ?? "ongoing",
    note: input.note ?? ""
  };
}

function createGameId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }

  return `game-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}
