import { describe, expect, it } from "vitest";
import { uciMoveToChinese } from "./PvNotation";

describe("PvNotation", () => {
  it("converts black cannon horizontal UCI move to Chinese notation", () => {
    expect(uciMoveToChinese("h2e2")).toBe("炮八平五");
  });

  it("converts red cannon horizontal UCI move to Chinese notation", () => {
    expect(uciMoveToChinese("h7e7")).toBe("炮二平五");
  });
});
