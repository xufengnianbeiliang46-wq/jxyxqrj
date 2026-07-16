import { describe, expect, it } from "vitest";
import { initialPieces, mockMoves } from "../data/mockData";
import { clampBoardPoint, createBoardLines, getLastMoveHighlight, getPiecePositions } from "./boardModel";

describe("boardModel", () => {
  it("creates standard xiangqi board lines", () => {
    const lines = createBoardLines();

    expect(lines.filter((line) => line.type === "horizontal")).toHaveLength(10);
    expect(lines.filter((line) => line.type === "vertical")).toHaveLength(16);
    expect(lines.filter((line) => line.type === "diagonal")).toHaveLength(4);
  });

  it("replays mock moves to the selected move index", () => {
    const positions = getPiecePositions(initialPieces, mockMoves, 1);
    const redCannon = positions.find((item) => item.piece.id === "r-c2");
    const blackKnight = positions.find((item) => item.piece.id === "b-n2");

    expect(redCannon?.position).toEqual({ x: 4, y: 7 });
    expect(blackKnight?.position).toEqual({ x: 6, y: 2 });
  });

  it("returns last move highlight for current move", () => {
    expect(getLastMoveHighlight(mockMoves, 0)).toEqual({
      from: { x: 7, y: 7 },
      to: { x: 4, y: 7 }
    });
  });

  it("clamps clicked board points to valid coordinates", () => {
    expect(clampBoardPoint({ x: -3, y: 12 })).toEqual({ x: 0, y: 9 });
    expect(clampBoardPoint({ x: 10, y: -1 })).toEqual({ x: 8, y: 0 });
  });
});
