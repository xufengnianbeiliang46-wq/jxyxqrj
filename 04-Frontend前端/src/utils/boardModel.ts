import type { BoardPoint, ChessPiece, MoveRecord } from "../types";

export interface BoardLine {
  type: "horizontal" | "vertical" | "diagonal";
  left: number;
  top: number;
  width?: number;
  height?: number;
  angle?: number;
}

export interface PiecePosition {
  piece: ChessPiece;
  position: BoardPoint;
}

export interface LastMoveHighlight {
  from: BoardPoint;
  to: BoardPoint;
}

export function createBoardLines(): BoardLine[] {
  const lines: BoardLine[] = [];

  for (let y = 0; y <= 9; y += 1) {
    lines.push(createStraightLine("horizontal", 0, y, 8, y));
  }

  lines.push(createStraightLine("vertical", 0, 0, 0, 9));
  lines.push(createStraightLine("vertical", 8, 0, 8, 9));

  for (let x = 1; x <= 7; x += 1) {
    lines.push(createStraightLine("vertical", x, 0, x, 4));
    lines.push(createStraightLine("vertical", x, 5, x, 9));
  }

  lines.push(createDiagonalLine(3, 0, 5, 2));
  lines.push(createDiagonalLine(5, 0, 3, 2));
  lines.push(createDiagonalLine(3, 7, 5, 9));
  lines.push(createDiagonalLine(5, 7, 3, 9));

  return lines;
}

export function getPiecePositions(
  pieces: ChessPiece[],
  moves: MoveRecord[],
  currentMoveIndex: number
): PiecePosition[] {
  const positions = new Map<string, BoardPoint>();

  pieces.forEach((piece) => {
    positions.set(piece.id, piece.start);
  });

  moves.slice(0, Math.max(0, currentMoveIndex + 1)).forEach((move) => {
    positions.set(move.pieceId, move.to);
  });

  return pieces.map((piece) => ({
    piece,
    position: positions.get(piece.id) ?? piece.start
  }));
}

export function getLastMoveHighlight(moves: MoveRecord[], currentMoveIndex: number): LastMoveHighlight | null {
  const move = moves[currentMoveIndex];

  if (!move) {
    return null;
  }

  return {
    from: move.from,
    to: move.to
  };
}

export function clampBoardPoint(point: BoardPoint): BoardPoint {
  return {
    x: clamp(point.x, 0, 8),
    y: clamp(point.y, 0, 9)
  };
}

export function gridX(x: number) {
  return 8 + x * (84 / 8);
}

export function gridY(y: number) {
  return 7 + y * (86 / 9);
}

export function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function createStraightLine(type: "horizontal" | "vertical", x1: number, y1: number, x2: number, y2: number): BoardLine {
  const startX = gridX(Math.min(x1, x2));
  const endX = gridX(Math.max(x1, x2));
  const startY = gridY(Math.min(y1, y2));
  const endY = gridY(Math.max(y1, y2));

  if (type === "horizontal") {
    return {
      type,
      left: startX,
      top: startY,
      width: endX - startX
    };
  }

  return {
    type,
    left: startX,
    top: startY,
    height: endY - startY
  };
}

function createDiagonalLine(x1: number, y1: number, x2: number, y2: number): BoardLine {
  const startX = gridX(x1);
  const startY = gridY(y1);
  const endX = gridX(x2);
  const endY = gridY(y2);
  const dx = endX - startX;
  const dy = endY - startY;
  const heightRatio = 9 / 8;
  const width = Math.sqrt(dx * dx + (dy * heightRatio) * (dy * heightRatio));
  const angle = Math.atan2(dy * heightRatio, dx) * 180 / Math.PI;

  return {
    type: "diagonal",
    left: startX,
    top: startY,
    width,
    angle
  };
}
