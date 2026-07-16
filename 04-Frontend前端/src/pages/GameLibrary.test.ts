import { describe, expect, it } from "vitest";
import type { GameRecord } from "../game/GameRecord";
import { filterGameRecords, gameResultLabel } from "./GameLibrary";

describe("GameLibrary filters", () => {
  const games: GameRecord[] = [
    createGame("game-1", "许银川", "吕钦", "2026-07-16T08:30:00.000Z"),
    createGame("game-2", "王天一", "郑惟桐", "2026-07-15T08:30:00.000Z"),
    createGame("game-3", "赵鑫鑫", "许银川", "2026-07-16T10:30:00.000Z")
  ];

  it("filters by red player, black player, and date", () => {
    expect(filterGameRecords(games, { redPlayerName: "许", blackPlayerName: "", createdDate: "" })).toHaveLength(1);
    expect(filterGameRecords(games, { redPlayerName: "", blackPlayerName: "许", createdDate: "" })).toHaveLength(1);
    expect(filterGameRecords(games, { redPlayerName: "", blackPlayerName: "", createdDate: "2026-07-16" })).toHaveLength(2);
  });

  it("combines search conditions", () => {
    const filtered = filterGameRecords(games, {
      redPlayerName: "赵",
      blackPlayerName: "许",
      createdDate: "2026-07-16"
    });

    expect(filtered.map((game) => game.id)).toEqual(["game-3"]);
  });

  it("formats game results for the library table", () => {
    expect(gameResultLabel("ongoing")).toBe("进行中");
    expect(gameResultLabel("red-win")).toBe("红胜");
    expect(gameResultLabel("black-win")).toBe("黑胜");
    expect(gameResultLabel("draw")).toBe("和棋");
  });
});

function createGame(id: string, redPlayerName: string, blackPlayerName: string, createdAt: string): GameRecord {
  return {
    id,
    createdAt,
    redPlayerName,
    blackPlayerName,
    currentFen: "9/9/9/9/9/9/9/9/9/9 r - - 0 1",
    initialFen: "9/9/9/9/9/9/9/9/9/9 r - - 0 1",
    moves: [],
    result: "ongoing",
    note: ""
  };
}
