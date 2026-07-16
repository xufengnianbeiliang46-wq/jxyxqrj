import type { MoveRecord, Piece, PieceType, Position } from "../engine/XiangQiEngineAdapter";

const redFiles = ["九", "八", "七", "六", "五", "四", "三", "二", "一"];
const blackFiles = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];
const chineseNumbers = ["零", "一", "二", "三", "四", "五", "六", "七", "八", "九"];

export function moveRecordToNotation(record: MoveRecord): string {
  const pieceName = pieceNameForNotation(record.piece);
  const fromFile = fileText(record.from, record.piece.color);
  const action = actionText(record.from, record.to, record.piece.color);
  const target = targetText(record.piece, record.from, record.to);

  return `${pieceName}${fromFile}${action}${target}`;
}

export function pieceNameForNotation(piece: Piece): string {
  const redLabels: Record<PieceType, string> = {
    king: "帅",
    advisor: "仕",
    bishop: "相",
    knight: "马",
    rook: "车",
    cannon: "炮",
    pawn: "兵"
  };
  const blackLabels: Record<PieceType, string> = {
    king: "将",
    advisor: "士",
    bishop: "象",
    knight: "马",
    rook: "车",
    cannon: "炮",
    pawn: "卒"
  };

  return piece.color === "red" ? redLabels[piece.type] : blackLabels[piece.type];
}

function actionText(from: Position, to: Position, color: Piece["color"]): "平" | "进" | "退" {
  if (from.y === to.y) {
    return "平";
  }

  const isForward = color === "red" ? to.y < from.y : to.y > from.y;
  return isForward ? "进" : "退";
}

function targetText(piece: Piece, from: Position, to: Position): string {
  if (from.y === to.y) {
    return fileText(to, piece.color);
  }

  if (usesStepDistance(piece.type, from, to)) {
    return distanceText(Math.abs(to.y - from.y), piece.color);
  }

  return fileText(to, piece.color);
}

function usesStepDistance(type: PieceType, from: Position, to: Position): boolean {
  return from.x === to.x && (type === "king" || type === "rook" || type === "cannon" || type === "pawn");
}

function fileText(position: Position, color: Piece["color"]): string {
  return color === "red" ? redFiles[position.x] : blackFiles[position.x];
}

function distanceText(distance: number, color: Piece["color"]): string {
  return color === "red" ? chineseNumbers[distance] : String(distance);
}
