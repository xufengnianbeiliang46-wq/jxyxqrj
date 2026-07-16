import type { ReviewRecord, ReviewSession } from "./ReviewRecord";
import { sortReviewsByMove } from "./ReviewRecord";

export type ReviewExportFormat = "json" | "pgn";

export interface ReviewExportResult {
  format: ReviewExportFormat;
  filename: string;
  mimeType: string;
  content: string;
}

export function exportReviewSession(session: ReviewSession, format: ReviewExportFormat = "json"): ReviewExportResult {
  if (format === "pgn") {
    return exportReviewSessionAsPGN(session);
  }

  return exportReviewSessionAsJSON(session);
}

export function exportReviewSessionAsJSON(session: ReviewSession): ReviewExportResult {
  const payload = {
    schema: "jxy-xiangqi-ai-review",
    version: "1.8",
    exportedAt: new Date().toISOString(),
    session
  };

  return {
    format: "json",
    filename: createReviewFilename(session, "json"),
    mimeType: "application/json;charset=utf-8",
    content: JSON.stringify(payload, null, 2)
  };
}

export function exportReviewSessionAsPGN(session: ReviewSession): ReviewExportResult {
  const headers = [
    ["Event", "jxy象棋AI复盘"],
    ["Date", session.game.createdAt.slice(0, 10).replace(/-/g, ".")],
    ["Red", session.game.redPlayerName],
    ["Black", session.game.blackPlayerName],
    ["Result", session.game.result],
    ["Engine", session.analysisSummary.engineName],
    ["Depth", session.analysisSummary.depth?.toString() ?? "unknown"],
    ["TotalMoves", session.analysisSummary.totalMoves.toString()],
    ["Mistakes", (session.analysisSummary.mistake + session.analysisSummary.blunder).toString()]
  ];
  const moves = formatReviewedMoves(session.reviews);

  return {
    format: "pgn",
    filename: createReviewFilename(session, "pgn"),
    mimeType: "application/x-chess-pgn;charset=utf-8",
    content: `${headers.map(([key, value]) => `[${key} "${escapePgnValue(value)}"]`).join("\n")}\n\n${moves}\n`
  };
}

export function downloadReviewExport(session: ReviewSession, format: ReviewExportFormat = "json"): ReviewExportResult {
  const result = exportReviewSession(session, format);

  if (typeof document === "undefined" || typeof URL === "undefined" || typeof Blob === "undefined") {
    return result;
  }

  const blob = new Blob([result.content], { type: result.mimeType });
  const href = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = href;
  anchor.download = result.filename;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(href);

  return result;
}

function formatReviewedMoves(reviews: ReviewRecord[]): string {
  return sortReviewsByMove(reviews)
    .map((review) => `${review.moveNumber}. ${review.userMove} {${review.severity}; eval ${review.evaluationAfter}; best ${review.bestMove}}`)
    .join(" ");
}

function createReviewFilename(session: ReviewSession, extension: string): string {
  const date = session.createdAt.slice(0, 10) || "unknown-date";
  const title = `${session.game.redPlayerName}-vs-${session.game.blackPlayerName}`.replace(/[\\/:*?"<>|\s]+/g, "-");

  return `jxy-review-${date}-${title}.${extension}`;
}

function escapePgnValue(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
}
