import { describe, expect, it } from "vitest";
import { parseUciMove, positionsToUciMove, pvToChinese, uciMoveToChinese } from "./PvNotation";

describe("PvNotation", () => {
  it("converts red cannon horizontal UCI move to Chinese notation", () => {
    expect(uciMoveToChinese("h2e2")).toBe("炮二平五");
  });

  it("converts black cannon horizontal UCI move to Chinese notation", () => {
    expect(uciMoveToChinese("h7e7")).toBe("炮八平五");
  });

  it("parses UCI coordinates into board positions", () => {
    expect(parseUciMove("b2e2")).toEqual({
      from: { x: 1, y: 7 },
      to: { x: 4, y: 7 }
    });
    expect(parseUciMove("b7e7")).toEqual({
      from: { x: 1, y: 2 },
      to: { x: 4, y: 2 }
    });
  });

  it("converts board positions and a legal PV without losing board context", () => {
    expect(positionsToUciMove({ x: 7, y: 7 }, { x: 4, y: 7 })).toBe("h2e2");
    expect(positionsToUciMove({ x: 7, y: 2 }, { x: 4, y: 2 })).toBe("h7e7");
    expect(pvToChinese(["h2e2", "h7e7"])).toEqual(["炮二平五", "炮8平5"]);
  });
});
