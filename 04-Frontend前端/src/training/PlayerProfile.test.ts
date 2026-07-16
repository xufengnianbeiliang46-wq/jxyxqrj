import { describe, expect, it } from "vitest";
import type { GameRecord } from "../game/GameRecord";
import type { ReviewSession } from "../review/ReviewRecord";
import { createPlayerProfile } from "./PlayerProfile";

describe("PlayerProfile", () => {
  it("summarizes player training and rating profile", () => {
    const games: GameRecord[] = [createGame("game-a"), createGame("game-b")];
    const sessions: ReviewSession[] = [
      {
        id: "session-a",
        game: games[0],
        reviews: [],
        analysisSummary: {
          totalMoves: 0,
          best: 0,
          excellent: 0,
          good: 0,
          inaccuracy: 0,
          mistake: 0,
          blunder: 0,
          issueCount: 0,
          averageLoss: 0,
          startEvaluation: 0,
          finalEvaluation: 0,
          biggestSwing: 0,
          engineName: "Pikafish",
          depth: 18,
          createdAt: "2026-07-16T00:00:00.000Z"
        },
        createdAt: "2026-07-16T00:00:00.000Z",
        updatedAt: "2026-07-17T00:00:00.000Z"
      }
    ];

    const profile = createPlayerProfile(
      games,
      sessions,
      { trainingCount: 6, correctCount: 4, accuracy: 66.7, mistakeDownTrend: 30, latestAttemptAt: null },
      { points: [], improvementSpeed: 30, longTermWeaknesses: [], summary: "稳定" },
      { opening: 70, middlegame: 65, endgame: 60, overall: 66, label: "进阶" }
    );

    expect(profile).toMatchObject({
      totalGames: 2,
      trainingCount: 6,
      accuracy: 66.7,
      errorTrend: 30,
      aiRating: 66,
      ratingLabel: "进阶",
      latestReviewAt: "2026-07-17T00:00:00.000Z"
    });
  });
});

function createGame(id: string): GameRecord {
  return {
    id,
    createdAt: "2026-07-16T00:00:00.000Z",
    redPlayerName: "红方",
    blackPlayerName: "黑方",
    currentFen: "fen",
    initialFen: "fen",
    moves: [],
    result: "ongoing",
    note: "档案测试"
  };
}
