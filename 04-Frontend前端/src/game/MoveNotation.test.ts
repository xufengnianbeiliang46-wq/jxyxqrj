import { describe, expect, it } from "vitest";
import { XiangQiEngineAdapter } from "../engine/XiangQiEngineAdapter";
import { moveRecordToNotation } from "./MoveNotation";

describe("MoveNotation", () => {
  it("converts red and black move records to xiangqi notation", () => {
    const engine = new XiangQiEngineAdapter();

    const redMove = engine.makeMove({ x: 7, y: 7 }, { x: 4, y: 7 });
    const blackMove = engine.makeMove({ x: 7, y: 0 }, { x: 6, y: 2 });

    expect(redMove.record).toBeDefined();
    expect(blackMove.record).toBeDefined();
    expect(moveRecordToNotation(redMove.record!)).toBe("炮二平五");
    expect(moveRecordToNotation(blackMove.record!)).toBe("马8进7");
  });
});
