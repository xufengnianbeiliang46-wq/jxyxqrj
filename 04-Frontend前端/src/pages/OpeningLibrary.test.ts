import { describe, expect, it } from "vitest";
import type { OpeningRecord } from "../opening/OpeningBook";
import { filterOpeningRecords, formatWinRate } from "./OpeningLibrary";

describe("OpeningLibrary helpers", () => {
  const openings: OpeningRecord[] = [
    createOpening("opening-a", "中炮开局", ["炮二平五", "马8进7"], ["中炮", "屏风马"], 75),
    createOpening("opening-b", "飞相局", ["相三进五"], ["稳健"], 50)
  ];

  it("filters by opening name, moves, tags, and FEN", () => {
    expect(filterOpeningRecords(openings, "中炮").map((opening) => opening.id)).toEqual(["opening-a"]);
    expect(filterOpeningRecords(openings, "相三进五").map((opening) => opening.id)).toEqual(["opening-b"]);
    expect(filterOpeningRecords(openings, "屏风马").map((opening) => opening.id)).toEqual(["opening-a"]);
    expect(filterOpeningRecords(openings, "fen-b").map((opening) => opening.id)).toEqual(["opening-b"]);
  });

  it("formats win rate values for display", () => {
    expect(formatWinRate(75)).toBe("75%");
    expect(formatWinRate(66.7)).toBe("66.7%");
  });
});

function createOpening(
  id: string,
  name: string,
  moves: string[],
  tags: string[],
  winRate: number
): OpeningRecord {
  return {
    id,
    name,
    moves,
    fen: id === "opening-a" ? "fen-a" : "fen-b",
    tags,
    usageCount: 2,
    winRate,
    createdAt: "2026-07-16T08:00:00.000Z",
    isFavorite: false
  };
}
