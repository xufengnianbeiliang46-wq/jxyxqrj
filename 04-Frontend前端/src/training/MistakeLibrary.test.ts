import { describe, expect, it } from "vitest";
import { MemoryGameStorage } from "../game/GameRepository";
import { createReviewRecord } from "../review/ReviewRecord";
import { buildMistakeLibrary, MistakeLibrary, mistakeTypeLabel } from "./MistakeLibrary";

describe("MistakeLibrary", () => {
  const reviews = [
    createReviewRecord({
      gameId: "game-a",
      moveNumber: 1,
      fen: "fen-1",
      userMove: "马8进7",
      bestMove: "车九平八",
      evaluationBefore: 20,
      evaluationAfter: -220,
      explanation: "错着",
      severity: "mistake"
    }),
    createReviewRecord({
      gameId: "game-b",
      moveNumber: 4,
      fen: "fen-4",
      userMove: "车一平二",
      bestMove: "炮八平五",
      evaluationBefore: 0,
      evaluationAfter: -360,
      explanation: "严重失误",
      severity: "blunder"
    }),
    createReviewRecord({
      gameId: "game-b",
      moveNumber: 5,
      fen: "fen-5",
      userMove: "炮二平五",
      bestMove: "炮二平五",
      evaluationBefore: -360,
      evaluationAfter: -330,
      explanation: "正常",
      severity: "good"
    })
  ];

  it("builds a grouped mistake library from review issues", () => {
    const mistakes = buildMistakeLibrary(reviews);

    expect(mistakes.map((mistake) => mistake.type)).toEqual(["blunder", "mistake"]);
    expect(mistakes[0]).toMatchObject({
      type: "blunder",
      count: 1,
      bestImprovements: ["炮八平五"]
    });
    expect(mistakeTypeLabel("inaccuracy")).toBe("疑问手");
  });

  it("persists refreshed mistake records", () => {
    const library = new MistakeLibrary(new MemoryGameStorage());

    library.refreshFromReviews(reviews);

    expect(library.list()).toHaveLength(2);
    library.clear();
    expect(library.list()).toEqual([]);
  });
});
