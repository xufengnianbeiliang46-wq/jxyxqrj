import type { ReviewRecord, ReviewSession } from "./ReviewRecord";
import { getReviewCategory, sortReviewsByMove } from "./ReviewRecord";
import { createProfessionalReviewReport } from "./ReviewReportModel";

export type ReviewExportFormat = "json" | "pgn" | "html" | "pdf";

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

  if (format === "html") {
    return exportReviewSessionAsHTML(session);
  }

  if (format === "pdf") {
    return exportReviewSessionAsPDF(session);
  }

  return exportReviewSessionAsJSON(session);
}

export function exportReviewSessionAsJSON(session: ReviewSession): ReviewExportResult {
  const payload = {
    schema: "jxy-xiangqi-ai-review",
    version: "2.9",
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
    ["Mistakes", (session.analysisSummary.mistake + session.analysisSummary.blunder + (session.analysisSummary.critical ?? 0)).toString()]
  ];
  const moves = formatReviewedMoves(session.reviews);

  return {
    format: "pgn",
    filename: createReviewFilename(session, "pgn"),
    mimeType: "application/x-chess-pgn;charset=utf-8",
    content: `${headers.map(([key, value]) => `[${key} "${escapePgnValue(value)}"]`).join("\n")}\n\n${moves}\n`
  };
}

export function exportReviewSessionAsHTML(session: ReviewSession): ReviewExportResult {
  return {
    format: "html",
    filename: createReviewFilename(session, "html"),
    mimeType: "text/html;charset=utf-8",
    content: createReviewReportHTML(session)
  };
}

export function exportReviewSessionAsPDF(session: ReviewSession): ReviewExportResult {
  return {
    format: "pdf",
    filename: createReviewFilename(session, "pdf"),
    mimeType: "text/html;charset=utf-8",
    content: createReviewReportHTML(session)
  };
}

export function downloadReviewExport(session: ReviewSession, format: ReviewExportFormat = "json"): ReviewExportResult {
  if (format === "pdf") {
    return printReviewSessionAsPDF(session);
  }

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

export function printReviewSessionAsPDF(session: ReviewSession): ReviewExportResult {
  const result = exportReviewSessionAsPDF(session);

  if (typeof window === "undefined") {
    return result;
  }

  const printWindow = window.open("", "_blank", "width=1200,height=900");

  if (!printWindow) {
    return result;
  }

  printWindow.document.open();
  printWindow.document.write(result.content);
  printWindow.document.close();
  printWindow.focus();
  printWindow.print();

  return result;
}

export function createReviewReportHTML(session: ReviewSession): string {
  const sortedReviews = sortReviewsByMove(session.reviews);
  const report = createProfessionalReviewReport(sortedReviews);
  const criticalReviews = sortedReviews.filter((review) => {
    const category = getReviewCategory(review);
    return category === "mistake" || category === "blunder" || category === "critical";
  });
  const keyReviews = criticalReviews.length > 0 ? criticalReviews.slice(0, 8) : sortedReviews.slice(0, 8);
  const boardFen = keyReviews[0]?.fen ?? session.game.currentFen ?? session.game.initialFen;

  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(session.game.redPlayerName)} 对 ${escapeHtml(session.game.blackPlayerName)} - jxy象棋AI复盘报告</title>
  <style>
    body { margin: 0; padding: 32px; color: #21180f; background: #f5efe3; font-family: "Microsoft YaHei", "Segoe UI", sans-serif; }
    h1, h2, h3 { margin: 0; }
    h1 { font-size: 28px; }
    h2 { margin-top: 28px; font-size: 18px; }
    p { line-height: 1.7; }
    .meta, .stats, .report-grid { display: grid; gap: 12px; }
    .meta { grid-template-columns: repeat(4, 1fr); margin: 20px 0; }
    .stats { grid-template-columns: repeat(7, 1fr); }
    .card { padding: 14px; border: 1px solid #d8c49e; border-radius: 8px; background: #fffaf0; }
    .card span { display: block; color: #735d3f; font-size: 12px; }
    .card strong { display: block; margin-top: 6px; font-size: 20px; }
    .report-grid { grid-template-columns: 320px 1fr; align-items: start; }
    .board { display: grid; grid-template-columns: repeat(9, 1fr); border: 8px solid #75451f; background: #c98640; }
    .cell { width: 32px; height: 32px; display: grid; place-items: center; border: 1px solid rgba(74, 42, 18, 0.42); font-weight: 700; }
    .red { color: #b11e2c; }
    .black { color: #1e1a16; }
    .curve { width: 100%; height: 160px; border: 1px solid #d8c49e; background: #fffaf0; }
    .curve line { stroke: #d3c09a; stroke-width: 1; }
    .curve polyline { fill: none; stroke: #2f8759; stroke-width: 2.6; }
    .comment { margin: 18px 0; padding: 14px; border-left: 4px solid #477fa8; background: #edf4f8; }
    table { width: 100%; border-collapse: collapse; margin-top: 12px; background: #fffaf0; }
    th, td { padding: 8px; border: 1px solid #d8c49e; text-align: left; font-size: 13px; }
    th { background: #ead9b9; }
    @media print { body { background: #fff; } .card, table, .curve { break-inside: avoid; } }
  </style>
</head>
<body>
  <h1>jxy象棋AI 专业复盘报告</h1>
  <p>${escapeHtml(session.game.redPlayerName)} 对 ${escapeHtml(session.game.blackPlayerName)}，${escapeHtml(formatResult(session.game.result))}</p>

  <section class="meta">
    <div class="card"><span>红方</span><strong>${escapeHtml(session.game.redPlayerName)}</strong></div>
    <div class="card"><span>黑方</span><strong>${escapeHtml(session.game.blackPlayerName)}</strong></div>
    <div class="card"><span>引擎</span><strong>${escapeHtml(session.analysisSummary.engineName)}</strong></div>
    <div class="card"><span>Depth</span><strong>${session.analysisSummary.depth ?? "-"}</strong></div>
  </section>

  <div class="comment"><strong>AI综合评价（${report.overallScore}分）</strong><p>${escapeHtml(report.aiEvaluation)}</p></div>

  <section class="stats">
    <div class="card"><span>Best</span><strong>${session.analysisSummary.best}</strong></div>
    <div class="card"><span>Excellent</span><strong>${session.analysisSummary.excellent}</strong></div>
    <div class="card"><span>Good</span><strong>${session.analysisSummary.good}</strong></div>
    <div class="card"><span>Inaccuracy</span><strong>${session.analysisSummary.inaccuracy}</strong></div>
    <div class="card"><span>Mistake</span><strong>${session.analysisSummary.mistake}</strong></div>
    <div class="card"><span>Blunder</span><strong>${session.analysisSummary.blunder}</strong></div>
    <div class="card"><span>Critical</span><strong>${session.analysisSummary.critical ?? 0}</strong></div>
  </section>

  <h2>棋盘截图与评分曲线</h2>
  <section class="report-grid">
    ${createBoardSnapshotHTML(boardFen)}
    ${createReportCurveSVG(sortedReviews)}
  </section>

  <h2>关键节点</h2>
  <table>
    <thead><tr><th>步数</th><th>原走法</th><th>等级</th><th>最佳着法</th><th>评分变化</th><th>Depth</th><th>PV变化</th><th>AI解释</th></tr></thead>
    <tbody>
      ${keyReviews.map((review) => `<tr><td>${review.moveNumber}</td><td>${escapeHtml(review.userMove)}</td><td>${escapeHtml(getReviewCategory(review))}</td><td>${escapeHtml(review.bestMoveNotation)}</td><td>${review.evaluationBefore} → ${review.evaluationAfter}</td><td>${review.depth ?? "-"}</td><td>${escapeHtml(review.principalVariationNotation.join(" ") || review.principalVariation.join(" "))}</td><td>${escapeHtml(review.explanation)}</td></tr>`).join("")}
    </tbody>
  </table>
</body>
</html>`;
}

function formatReviewedMoves(reviews: ReviewRecord[]): string {
  return sortReviewsByMove(reviews)
    .map((review) => `${review.moveNumber}. ${review.userMove} {${getReviewCategory(review)}; eval ${review.evaluationAfter}; best ${review.bestMove}}`)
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

function createReportCurveSVG(reviews: ReviewRecord[]): string {
  const values = sortReviewsByMove(reviews).map((review) => review.evaluationAfter);

  if (values.length === 0) {
    return '<div class="curve card">暂无评分曲线</div>';
  }

  const min = Math.min(...values, 0);
  const max = Math.max(...values, 0);
  const range = Math.max(max - min, 1);
  const points = values
    .map((value, index) => {
      const x = values.length === 1 ? 50 : (index / (values.length - 1)) * 100;
      const y = 90 - ((value - min) / range) * 80;
      return `${roundChartNumber(x)},${roundChartNumber(y)}`;
    })
    .join(" ");
  const baselineY = 90 - ((0 - min) / range) * 80;

  return `<svg class="curve" viewBox="0 0 100 100" role="img" aria-label="AI评分曲线"><line x1="0" y1="${roundChartNumber(baselineY)}" x2="100" y2="${roundChartNumber(baselineY)}"></line><polyline points="${points}"></polyline></svg>`;
}

function createBoardSnapshotHTML(fen: string): string {
  const board = parseFenBoard(fen);

  return `<div class="board" aria-label="棋盘截图">${board
    .flat()
    .map((piece) => `<div class="cell ${piece?.color ?? ""}">${piece ? escapeHtml(piece.text) : ""}</div>`)
    .join("")}</div>`;
}

function parseFenBoard(fen: string): Array<Array<{ text: string; color: "red" | "black" } | null>> {
  const boardPart = fen.split(/\s+/)[0] ?? "";
  const rows = boardPart.split("/");

  return Array.from({ length: 10 }, (_, rowIndex) => parseFenRow(rows[rowIndex] ?? "9"));
}

function parseFenRow(row: string): Array<{ text: string; color: "red" | "black" } | null> {
  const cells: Array<{ text: string; color: "red" | "black" } | null> = [];

  for (const char of row) {
    const emptyCount = Number(char);

    if (Number.isInteger(emptyCount) && emptyCount > 0) {
      cells.push(...Array.from({ length: emptyCount }, () => null));
      continue;
    }

    cells.push(pieceFromFen(char));
  }

  return cells.concat(Array.from({ length: Math.max(0, 9 - cells.length) }, () => null)).slice(0, 9);
}

function pieceFromFen(char: string): { text: string; color: "red" | "black" } | null {
  const labels: Record<string, string> = {
    k: "将",
    a: "士",
    b: "象",
    n: "马",
    r: "车",
    c: "炮",
    p: "卒"
  };
  const key = char.toLowerCase();
  const text = labels[key];

  if (!text) {
    return null;
  }

  return {
    text: char === char.toUpperCase() ? (key === "k" ? "帅" : key === "b" ? "相" : key === "a" ? "仕" : key === "p" ? "兵" : text) : text,
    color: char === char.toUpperCase() ? "red" : "black"
  };
}

function formatResult(result: string): string {
  const labels: Record<string, string> = {
    ongoing: "进行中",
    "red-win": "红胜",
    "black-win": "黑胜",
    draw: "和棋"
  };

  return labels[result] ?? result;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function roundChartNumber(value: number): string {
  return value.toFixed(2).replace(/\.?0+$/, "");
}
