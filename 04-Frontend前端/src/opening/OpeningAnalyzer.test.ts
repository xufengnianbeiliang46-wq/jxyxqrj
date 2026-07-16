import { describe, expect, it } from "vitest";
import { XiangQiEngineAdapter } from "../engine/XiangQiEngineAdapter";
import { createGameRecord, type GameRecord, type GameResult } from "../game/GameRecord";
import { OpeningAnalyzer } from "./OpeningAnalyzer";

describe("OpeningAnalyzer", () => {
  it("groups the first ten moves and calculates usage count and win rate", () => {
    const games = [
      createGame("game-red-win", "red-win"),
      createGame("game-draw", "draw")
    ];

    const openings = OpeningAnalyzer.analyzeGames(games);

    expect(openings).toHaveLength(1);
    expect(openings[0].name).toBe("中炮开局");
    expect(openings[0].moves).toEqual(["炮二平五", "马8进7"]);
    expect(openings[0].usageCount).toBe(2);
    expect(openings[0].winRate).toBe(75);
    expect(openings[0].tags).toContain("中炮");
    expect(openings[0].tags).toContain("屏风马");
  });

  it("ignores games without move records", () => {
    const emptyGame: GameRecord = {
      ...createGame("game-empty", "ongoing"),
      moves: []
    };

    expect(OpeningAnalyzer.analyzeGames([emptyGame])).toEqual([]);
  });
});

function createGame(id: string, result: GameResult): GameRecord {
  const engine = new XiangQiEngineAdapter();
  const initialFen = engine.getBoardState().fen;

  engine.makeMove({ x: 7, y: 7 }, { x: 4, y: 7 });
  const moveResult = engine.makeMove({ x: 7, y: 0 }, { x: 6, y: 2 });

  return {
    ...createGameRecord({
      redPlayerName: "红方",
      blackPlayerName: "黑方",
      initialFen,
      currentFen: moveResult.state.fen,
      moves: moveResult.state.history,
      result,
      note: "开局统计测试"
    }),
    id,
    createdAt: `2026-07-16T0${id.endsWith("draw") ? "9" : "8"}:00:00.000Z`
  };
}
