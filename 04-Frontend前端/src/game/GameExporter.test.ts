import { describe, expect, it } from "vitest";
import type { GameRecord } from "./GameRecord";
import { exportGame, reservedGameExportFormats } from "./GameExporter";

describe("GameExporter", () => {
  it("exports a game record as JSON", () => {
    const game = createGame();
    const result = exportGame(game);
    const parsed = JSON.parse(result.content) as { schema: string; version: string; game: GameRecord };

    expect(result.format).toBe("json");
    expect(result.filename).toBe("jxy-2026-07-16-红方-vs-黑方.json");
    expect(result.mimeType).toContain("application/json");
    expect(parsed.schema).toBe("jxy-xiangqi-game-record");
    expect(parsed.version).toBe("0.6");
    expect(parsed.game.id).toBe(game.id);
    expect(parsed.game.currentFen).toBe(game.currentFen);
  });

  it("reserves professional xiangqi export formats for later versions", () => {
    expect(reservedGameExportFormats).toEqual(["pgn", "xqf", "cbl"]);
    expect(() => exportGame(createGame(), "xqf")).toThrow("导出接口已预留");
  });
});

function createGame(): GameRecord {
  return {
    id: "game-export",
    createdAt: "2026-07-16T08:30:00.000Z",
    redPlayerName: "红方",
    blackPlayerName: "黑方",
    currentFen: "9/9/9/9/9/9/9/9/9/9 r - - 0 1",
    initialFen: "9/9/9/9/9/9/9/9/9/9 r - - 0 1",
    moves: [],
    result: "ongoing",
    note: "导出测试"
  };
}
