import { XiangQiEngineAdapter, type Position } from "../engine/XiangQiEngineAdapter";
import { moveRecordToNotation } from "../game/MoveNotation";
import {
  parseUciMove as parsePikafishUciMove,
  positionsToUciMove as boardPositionsToUciMove
} from "./PikafishEngine";

const chineseNumbers = ["一", "二", "三", "四", "五", "六", "七", "八", "九"];
const pieceNames: Record<string, string> = {
  k: "将",
  a: "士",
  b: "象",
  n: "马",
  r: "车",
  c: "炮",
  p: "兵"
};

export function uciMoveToChinese(move: string, fen = new XiangQiEngineAdapter().getBoardState().fen): string {
  const parsedMove = parseUciMove(move);

  if (!parsedMove) {
    return move;
  }

  const piece = findFenPiece(fen, parsedMove.from.x, parsedMove.from.y);

  if (!piece) {
    return move;
  }

  const pieceName = pieceNames[piece.toLowerCase()] ?? "";
  const isRed = piece === piece.toUpperCase();
  const fromFile = fileName(parsedMove.from.x, isRed);
  const toFile = fileName(parsedMove.to.x, isRed);

  if (parsedMove.from.y === parsedMove.to.y) {
    return `${pieceName}${fromFile}平${toFile}`;
  }

  const forward = isRed ? parsedMove.to.y < parsedMove.from.y : parsedMove.to.y > parsedMove.from.y;
  const direction = forward ? "进" : "退";
  const targetText = ["n", "b", "a"].includes(piece.toLowerCase())
    ? toFile
    : chineseNumbers[Math.abs(parsedMove.to.y - parsedMove.from.y) - 1] ?? String(Math.abs(parsedMove.to.y - parsedMove.from.y));

  return `${pieceName}${fromFile}${direction}${targetText}`;
}

export function pvToChinese(moves: string[], fen = new XiangQiEngineAdapter().getBoardState().fen): string[] {
  let engine: XiangQiEngineAdapter;

  try {
    engine = new XiangQiEngineAdapter(fen);
  } catch {
    return moves.map((move) => uciMoveToChinese(move, fen));
  }

  return moves.map((move) => {
    const currentFen = engine.getBoardState().fen;
    const parsedMove = parseUciMove(move);

    if (!parsedMove) {
      return move;
    }

    const result = engine.makeMove(parsedMove.from, parsedMove.to);
    return result.success && result.record ? moveRecordToNotation(result.record) : uciMoveToChinese(move, currentFen);
  });
}

export function positionsToUciMove(from: Position, to: Position): string {
  return boardPositionsToUciMove(from, to);
}

export function parseUciMove(move: string): { from: { x: number; y: number }; to: { x: number; y: number } } | null {
  return parsePikafishUciMove(move);
}

function findFenPiece(fen: string, x: number, y: number): string | null {
  const boardPart = fen.split(/\s+/)[0] ?? "";
  const rows = boardPart.split("/");
  const row = rows[y];

  if (!row) {
    return null;
  }

  let currentX = 0;

  for (const char of row) {
    const emptyCount = Number.parseInt(char, 10);

    if (Number.isFinite(emptyCount)) {
      currentX += emptyCount;
      continue;
    }

    if (currentX === x) {
      return char;
    }

    currentX += 1;
  }

  return null;
}

function fileName(x: number, isRed: boolean): string {
  return isRed ? chineseNumbers[8 - x] : chineseNumbers[x];
}
