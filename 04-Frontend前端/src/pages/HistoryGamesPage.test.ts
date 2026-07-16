import { describe, expect, it } from "vitest";
import type { GameRecord } from "../game/GameRecord";
import { filterHistoryGames } from "./HistoryGamesPage";

describe("HistoryGamesPage helpers", () => {
  const games: GameRecord[] = [
    createGame("game-1", "红方", "Pikafish 2026", "ongoing"),
    createGame("game-2", "许银川", "Pikafish 2025", "red-win"),
    createGame("game-3", "吕钦", "ElephantEye", "black-win")
  ];

  it("filters history games by player, engine, and result", () => {
    expect(filterHistoryGames(games, "许", "all").map((game) => game.id)).toEqual(["game-2"]);
    expect(filterHistoryGames(games, "pikafish", "all").map((game) => game.id)).toEqual(["game-1", "game-2"]);
    expect(filterHistoryGames(games, "", "ongoing").map((game) => game.id)).toEqual(["game-1"]);
  });
});

function createGame(id: string, redPlayerName: string, engineVersion: string, result: GameRecord["result"]): GameRecord {
  return {
    id,
    createdAt: "2026-07-17T00:00:00.000Z",
    startedAt: "2026-07-17T00:00:00.000Z",
    redPlayerName,
    blackPlayerName: "黑方",
    playerSide: "red",
    aiLevel: {
      label: "普通",
      depth: 12,
      moveTimeMs: 2500,
      threads: 4,
      hash: 512,
      multiPV: 3
    },
    engineVersion,
    currentFen: "fen-current",
    initialFen: "fen-initial",
    moves: [],
    moveAnalyses: [],
    result,
    note: ""
  };
}
