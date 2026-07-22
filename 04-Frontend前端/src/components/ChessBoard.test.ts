import { describe, expect, it } from "vitest";
import { parseUciMove } from "../ai/PvNotation";
import { XiangQiEngineAdapter } from "../engine/XiangQiEngineAdapter";
import { formatPieceCode } from "./ChessBoard";

describe("ChessBoard piece codes", () => {
  it("keeps compact ids and shortens ids rebuilt from FEN", () => {
    expect(formatPieceCode({ id: "r-c2", color: "red", type: "cannon" })).toBe("r-c2");
    expect(formatPieceCode({ id: "black-knight-8", color: "black", type: "knight" })).toBe("b-n8");
    expect(formatPieceCode({ id: "red-king-5", color: "red", type: "king" })).toBe("r-k5");
  });

  it("applies Pikafish bestmove coordinates as legal automatic board moves", () => {
    const engine = new XiangQiEngineAdapter();
    const redMove = parseUciMove("h2e2");

    expect(redMove).not.toBeNull();
    const redResult = engine.makeMove(redMove!.from, redMove!.to);

    expect(redResult.success).toBe(true);
    expect(redResult.record?.piece.color).toBe("red");

    const blackMove = parseUciMove("h7e7");

    expect(blackMove).not.toBeNull();
    const blackResult = engine.makeMove(blackMove!.from, blackMove!.to);

    expect(blackResult.success).toBe(true);
    expect(blackResult.record?.piece.color).toBe("black");
  });
});
