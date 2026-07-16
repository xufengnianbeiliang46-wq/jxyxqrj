import { describe, expect, it } from "vitest";
import { parseUciMove, uciMoveToChinese } from "./PvNotation";

describe("PvNotation", () => {
  it("converts black cannon horizontal UCI move to Chinese notation", () => {
    expect(uciMoveToChinese("h2e2")).toBe("炮八平五");
  });

  it("converts red cannon horizontal UCI move to Chinese notation", () => {
    expect(uciMoveToChinese("h7e7")).toBe("炮二平五");
  });

  it("parses UCI coordinates into board positions", () => {
    expect(parseUciMove("b7e7")).toEqual({
      from: { x: 1, y: 7 },
      to: { x: 4, y: 7 }
    });
  });
});
