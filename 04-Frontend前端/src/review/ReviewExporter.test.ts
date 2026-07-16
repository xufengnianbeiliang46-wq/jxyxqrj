import { describe, expect, it } from "vitest";
import type { GameRecord } from "../game/GameRecord";
import { exportReviewSessionAsHTML, exportReviewSessionAsJSON, exportReviewSessionAsPDF, exportReviewSessionAsPGN } from "./ReviewExporter";
import { createReviewRecord, createReviewSession } from "./ReviewRecord";

describe("ReviewExporter", () => {
  it("exports a review session as JSON", () => {
    const session = createTestSession();
    const result = exportReviewSessionAsJSON(session);
    const payload = JSON.parse(result.content);

    expect(result.filename).toContain("jxy-review");
    expect(result.mimeType).toBe("application/json;charset=utf-8");
    expect(payload.schema).toBe("jxy-xiangqi-ai-review");
    expect(payload.version).toBe("1.9");
    expect(payload.session.analysisSummary.totalMoves).toBe(2);
  });

  it("exports a review session as PGN with review comments", () => {
    const session = createTestSession();
    const result = exportReviewSessionAsPGN(session);

    expect(result.format).toBe("pgn");
    expect(result.content).toContain('[Event "jxy象棋AI复盘"]');
    expect(result.content).toContain('[Engine "Pikafish"]');
    expect(result.content).toContain("1. 炮二平五 {best; eval 120; best 炮二平五}");
    expect(result.content).toContain("2. 马8进7 {mistake; eval -180; best 车九平八}");
  });

  it("exports an HTML report with board snapshot, curve and key nodes", () => {
    const session = createTestSession();
    const result = exportReviewSessionAsHTML(session);

    expect(result.format).toBe("html");
    expect(result.filename).toMatch(/\.html$/);
    expect(result.content).toContain("jxy象棋AI 专业复盘报告");
    expect(result.content).toContain("棋盘截图与评分曲线");
    expect(result.content).toContain("class=\"board\"");
    expect(result.content).toContain("class=\"curve\"");
    expect(result.content).toContain("关键节点");
  });

  it("prepares print-PDF output as printable HTML", () => {
    const session = createTestSession();
    const result = exportReviewSessionAsPDF(session);

    expect(result.format).toBe("pdf");
    expect(result.filename).toMatch(/\.pdf$/);
    expect(result.mimeType).toBe("text/html;charset=utf-8");
    expect(result.content).toContain("@media print");
  });
});

function createTestSession() {
  const game: GameRecord = {
    id: "game-export",
    createdAt: "2026-07-16T00:00:00.000Z",
    redPlayerName: "红方",
    blackPlayerName: "黑方",
    currentFen: "9/9/9/9/9/9/9/9/9/9 r - - 0 1",
    initialFen: "9/9/9/9/9/9/9/9/9/9 r - - 0 1",
    moves: [],
    result: "ongoing",
    note: "导出测试"
  };
  const reviews = [
    createReviewRecord({
      gameId: game.id,
      moveNumber: 1,
      fen: "9/9/9/9/9/9/9/9/9/9 r - - 0 1",
      userMove: "炮二平五",
      bestMove: "炮二平五",
      evaluationBefore: 0,
      evaluationAfter: 120,
      explanation: "最佳",
      severity: "best"
    }),
    createReviewRecord({
      gameId: game.id,
      moveNumber: 2,
      fen: "9/9/9/9/9/9/9/9/9/9 b - - 1 1",
      userMove: "马8进7",
      bestMove: "车九平八",
      evaluationBefore: 120,
      evaluationAfter: -180,
      explanation: "错着",
      severity: "mistake"
    })
  ];

  return createReviewSession(game, reviews, {
    engineName: "Pikafish",
    depth: 18,
    createdAt: "2026-07-16T00:10:00.000Z"
  });
}
