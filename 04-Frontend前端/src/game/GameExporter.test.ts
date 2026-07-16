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
    expect(parsed.version).toBe("2.8");
    expect(parsed.game.id).toBe(game.id);
    expect(parsed.game.currentFen).toBe(game.currentFen);
  });

  it("exports PGN and Chinese standard notation", () => {
    const game = createGame();
    const pgn = exportGame(game, "pgn");
    const chinese = exportGame(game, "chinese");

    expect(pgn.format).toBe("pgn");
    expect(pgn.content).toContain("[Event \"jxy象棋AI\"]");
    expect(pgn.content).toContain("[AILevel \"普通 Depth 12\"]");
    expect(chinese.format).toBe("chinese");
    expect(chinese.content).toContain("jxy象棋AI 标准棋谱");
    expect(chinese.content).toContain("AI等级：普通 Depth 12");
  });

  it("reserves binary professional xiangqi export formats for later versions", () => {
    expect(reservedGameExportFormats).toEqual(["xqf", "cbl"]);
    expect(() => exportGame(createGame(), "xqf")).toThrow("导出接口已预留");
  });
});

function createGame(): GameRecord {
  return {
    id: "game-export",
    createdAt: "2026-07-16T08:30:00.000Z",
    startedAt: "2026-07-16T08:30:00.000Z",
    redPlayerName: "红方",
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
    engineVersion: "Pikafish Test",
    currentFen: "9/9/9/9/9/9/9/9/9/9 r - - 0 1",
    initialFen: "9/9/9/9/9/9/9/9/9/9 r - - 0 1",
    moves: [],
    moveAnalyses: [],
    result: "ongoing",
    note: "导出测试"
  };
}
