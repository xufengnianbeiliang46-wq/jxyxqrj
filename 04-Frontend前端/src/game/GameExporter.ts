import type { GameRecord } from "./GameRecord";

export type GameExportFormat = "json" | "pgn" | "xqf" | "cbl";

export interface GameExportResult {
  format: GameExportFormat;
  filename: string;
  mimeType: string;
  content: string;
}

export const reservedGameExportFormats: GameExportFormat[] = ["pgn", "xqf", "cbl"];

export function exportGame(game: GameRecord, format: GameExportFormat = "json"): GameExportResult {
  if (format !== "json") {
    throw new Error(`${format.toUpperCase()} 导出接口已预留，当前版本先支持 JSON`);
  }

  return exportGameAsJSON(game);
}

export function exportGameAsJSON(game: GameRecord): GameExportResult {
  const payload = {
    schema: "jxy-xiangqi-game-record",
    version: "0.6",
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
