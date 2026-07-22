import { Board } from "./board.js";
import type { Color, Piece, PieceType } from "./types.js";
import { BOARD_HEIGHT, BOARD_WIDTH } from "./utils.js";

const pieceToFen: Record<PieceType, string> = {
  king: "k",
  advisor: "a",
  bishop: "b",
  knight: "n",
  rook: "r",
  cannon: "c",
  pawn: "p"
};

const fenToPiece: Record<string, PieceType> = {
  k: "king",
  a: "advisor",
  b: "bishop",
  n: "knight",
  r: "rook",
  c: "cannon",
  p: "pawn"
};

export function serializeFEN(board: Board): string {
  const rows: string[] = [];

  for (let y = 0; y < BOARD_HEIGHT; y += 1) {
    let row = "";
    let emptyCount = 0;

    for (let x = 0; x < BOARD_WIDTH; x += 1) {
      const piece = board.getPiece({ x, y });

      if (!piece) {
        emptyCount += 1;
        continue;
      }

      if (emptyCount > 0) {
        row += String(emptyCount);
        emptyCount = 0;
      }

      const code = pieceToFen[piece.type];
      row += piece.color === "red" ? code.toUpperCase() : code;
    }

    if (emptyCount > 0) {
      row += String(emptyCount);
    }

    rows.push(row);
  }

  return `${rows.join("/")} ${board.sideToMove === "red" ? "w" : "b"} - - 0 ${board.moveNumber}`;
}

export function loadFEN(fen: string): Board {
  const [placement, side = "r", , , , moveNumber = "1"] = fen.trim().split(/\s+/);

  if (!placement) {
    throw new Error("Invalid FEN: missing piece placement");
  }

  const rows = placement.split("/");

  if (rows.length !== BOARD_HEIGHT) {
    throw new Error(`Invalid FEN: expected ${BOARD_HEIGHT} rows`);
  }

  const board = Board.empty(parseSide(side));
  let idCounter = 1;

  rows.forEach((row, y) => {
    let x = 0;

    for (const char of row) {
      if (/\d/.test(char)) {
        x += Number(char);
        continue;
      }

      const type = fenToPiece[char.toLowerCase()];
      if (!type) {
        throw new Error(`Invalid FEN piece: ${char}`);
      }

      if (x >= BOARD_WIDTH) {
        throw new Error(`Invalid FEN row width at row ${y}`);
      }

      const color: Color = char === char.toUpperCase() ? "red" : "black";
      const piece: Piece = {
        id: `${color}-${type}-${idCounter++}`,
        color,
        type
      };

      board.setPiece({ x, y }, piece);
      x += 1;
    }

    if (x !== BOARD_WIDTH) {
      throw new Error(`Invalid FEN row width at row ${y}: ${x}`);
    }
  });

  board.moveNumber = Number.parseInt(moveNumber, 10) || 1;
  return board;
}

function parseSide(side: string): Color {
  if (side === "r" || side === "w" || side === "red") {
    return "red";
  }

  if (side === "b" || side === "black") {
    return "black";
  }

  throw new Error(`Invalid FEN side to move: ${side}`);
}
