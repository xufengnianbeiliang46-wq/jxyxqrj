import { describe, expect, it } from "vitest";
import { formatPieceCode } from "./ChessBoard";

describe("ChessBoard piece codes", () => {
  it("keeps compact ids and shortens ids rebuilt from FEN", () => {
    expect(formatPieceCode({ id: "r-c2", color: "red", type: "cannon" })).toBe("r-c2");
    expect(formatPieceCode({ id: "black-knight-8", color: "black", type: "knight" })).toBe("b-n8");
    expect(formatPieceCode({ id: "red-king-5", color: "red", type: "king" })).toBe("r-k5");
  });
});
