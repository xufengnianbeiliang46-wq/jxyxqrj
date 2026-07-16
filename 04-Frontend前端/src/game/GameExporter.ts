import type { GameRecord } from "./GameRecord";
import { moveRecordToNotation } from "./MoveNotation";

export type GameExportFormat = "json" | "pgn" | "chinese" | "xqf" | "cbl";

export interface GameExportResult {
  format: GameExportFormat;
  filename: string;
  mimeType: string;
  content: string;
}

export const reservedGameExportFormats: GameExportFormat[] = ["xqf", "cbl"];

export function exportGame(game: GameRecord, format: GameExportFormat = "json"): GameExportResult {
  if (format === "json") {
    return exportGameAsJSON(game);
  }

  if (format === "pgn") {
    return exportGameAsPGN(game);
  }

  if (format === "chinese") {
    return exportGameAsChineseNotation(game);
  }

  throw new Error(`${format.toUpperCase()} 导出接口已预留，当前版本支持 JSON、PGN 和中文标准棋谱`);
}

export function exportGameAsJSON(game: GameRecord): GameExportResult {
  const payload = {
    schema: "jxy-xiangqi-game-record",
    version: "2.8",
    exportedAt: new Date().toISOString(),
    game
  };

  return {
    format: "json",
    filename: createExportFilename(game, "json"),
    mimeType: "application/json;charset=utf-8",
    content: JSON.stringify(payload, null, 2)
  };
}

export function exportGameAsPGN(game: GameRecord): GameExportResult {
  const content = [
    `[Event "jxy象棋AI"]`,
    `[Date "${formatPgnDate(game.startedAt ?? game.createdAt)}"]`,
    `[Red "${escapePgnValue(game.redPlayerName)}"]`,
    `[Black "${escapePgnValue(game.blackPlayerName)}"]`,
    `[Result "${gameResultToPgn(game.result)}"]`,
    `[Engine "${escapePgnValue(game.engineVersion ?? "Pikafish")}"]`,
    `[AILevel "${escapePgnValue(formatAiLevel(game))}"]`,
    `[InitialFen "${escapePgnValue(game.initialFen)}"]`,
    `[CurrentFen "${escapePgnValue(game.currentFen)}"]`,
    "",
    formatPgnMoves(game),
    ""
  ].join("\n");

  return {
    format: "pgn",
    filename: createExportFilename(game, "pgn"),
    mimeType: "application/x-chess-pgn;charset=utf-8",
    content
  };
}

export function exportGameAsChineseNotation(game: GameRecord): GameExportResult {
  const lines = [
    "jxy象棋AI 标准棋谱",
    `开始时间：${formatDisplayDate(game.startedAt ?? game.createdAt)}`,
    `红方：${game.redPlayerName}`,
    `黑方：${game.blackPlayerName}`,
    `玩家执棋：${game.playerSide === "black" ? "黑方" : "红方"}`,
    `AI等级：${formatAiLevel(game)}`,
    `引擎版本：${game.engineVersion ?? "Pikafish"}`,
    `结果：${gameResultLabel(game.result)}`,
    `初始FEN：${game.initialFen}`,
    `当前FEN：${game.currentFen}`,
    "",
    "棋步：",
    ...game.moves.map((_, index) => formatChineseMoveLine(game, index))
  ];

  return {
    format: "chinese",
    filename: createExportFilename(game, "txt"),
    mimeType: "text/plain;charset=utf-8",
    content: `${lines.join("\n")}\n`
  };
}

export function downloadGameExport(game: GameRecord, format: GameExportFormat = "json"): GameExportResult {
  const result = exportGame(game, format);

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

function createExportFilename(game: GameRecord, extension: string): string {
  const date = game.createdAt.slice(0, 10) || "unknown-date";
  const title = `${game.redPlayerName}-vs-${game.blackPlayerName}`.replace(/[\\/:*?"<>|\s]+/g, "-");

  return `jxy-${date}-${title}.${extension}`;
}

function formatPgnMoves(game: GameRecord): string {
  if (game.moves.length === 0) {
    return gameResultToPgn(game.result);
  }

  const chunks: string[] = [];

  for (let index = 0; index < game.moves.length; index += 2) {
    const moveNumber = Math.floor(index / 2) + 1;
    const redMove = moveRecordToNotation(game.moves[index]);
    const blackMove = game.moves[index + 1] ? moveRecordToNotation(game.moves[index + 1]) : "";
    chunks.push(`${moveNumber}. ${redMove}${blackMove ? ` ${blackMove}` : ""}`);
  }

  chunks.push(gameResultToPgn(game.result));
  return chunks.join(" ");
}

function formatChineseMoveLine(game: GameRecord, index: number): string {
  const move = game.moves[index];
  const analysis = game.moveAnalyses?.find((item) => item.moveNumber === index + 1);
  const sideText = move.piece.color === "red" ? "红" : "黑";
  const evaluation = analysis?.evaluation ? `  评分：${analysis.evaluation}` : "";
  const depth = analysis?.depth ? `  Depth ${analysis.depth}` : "";
  const pv = analysis?.principalVariation.length ? `  PV：${analysis.principalVariation.join(" ")}` : "";

  return `${index + 1}. ${sideText} ${moveRecordToNotation(move)}${evaluation}${depth}${pv}`;
}

function formatAiLevel(game: GameRecord): string {
  if (!game.aiLevel) {
    return "未记录";
  }

  return `${game.aiLevel.label} Depth ${game.aiLevel.depth}`;
}

function formatPgnDate(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "????.??.??";
  }

  return [
    date.getFullYear().toString().padStart(4, "0"),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0")
  ].join(".");
}

function formatDisplayDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString("zh-CN");
}

function gameResultToPgn(result: GameRecord["result"]): string {
  const labels: Record<GameRecord["result"], string> = {
    ongoing: "*",
    "red-win": "1-0",
    "black-win": "0-1",
    draw: "1/2-1/2"
  };

  return labels[result];
}

function gameResultLabel(result: GameRecord["result"]): string {
  const labels: Record<GameRecord["result"], string> = {
    ongoing: "进行中",
    "red-win": "红胜",
    "black-win": "黑胜",
    draw: "和棋"
  };

  return labels[result];
}

function escapePgnValue(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/"/g, "\\\"");
}
