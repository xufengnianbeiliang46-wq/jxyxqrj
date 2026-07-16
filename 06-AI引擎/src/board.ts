import type { Color, Move, MoveRecord, Piece, PieceType, Position } from "./types.js";
import { BOARD_HEIGHT, BOARD_WIDTH, isInsideBoard, oppositeColor } from "./utils.js";

export type Square = Piece | null;

export class Board {
  private squares: Square[][];
  sideToMove: Color;
  moveNumber: number;
  readonly history: MoveRecord[];

  constructor(squares?: Square[][], sideToMove: Color = "red", moveNumber = 1, history: MoveRecord[] = []) {
    this.squares = squares ? cloneSquares(squares) : createEmptySquares();
    this.sideToMove = sideToMove;
    this.moveNumber = moveNumber;
    this.history = [...history];
  }

  static empty(sideToMove: Color = "red"): Board {
    return new Board(undefined, sideToMove);
  }

  static initial(): Board {
    const board = Board.empty("red");
    const pieces: Array<[Position, PieceType, Color, string]> = [
      [{ x: 0, y: 0 }, "rook", "black", "b-r1"],
      [{ x: 1, y: 0 }, "knight", "black", "b-n1"],
      [{ x: 2, y: 0 }, "bishop", "black", "b-b1"],
      [{ x: 3, y: 0 }, "advisor", "black", "b-a1"],
      [{ x: 4, y: 0 }, "king", "black", "b-k"],
      [{ x: 5, y: 0 }, "advisor", "black", "b-a2"],
      [{ x: 6, y: 0 }, "bishop", "black", "b-b2"],
      [{ x: 7, y: 0 }, "knight", "black", "b-n2"],
      [{ x: 8, y: 0 }, "rook", "black", "b-r2"],
      [{ x: 1, y: 2 }, "cannon", "black", "b-c1"],
      [{ x: 7, y: 2 }, "cannon", "black", "b-c2"],
      [{ x: 0, y: 3 }, "pawn", "black", "b-p1"],
      [{ x: 2, y: 3 }, "pawn", "black", "b-p2"],
      [{ x: 4, y: 3 }, "pawn", "black", "b-p3"],
      [{ x: 6, y: 3 }, "pawn", "black", "b-p4"],
      [{ x: 8, y: 3 }, "pawn", "black", "b-p5"],
      [{ x: 0, y: 6 }, "pawn", "red", "r-p1"],
      [{ x: 2, y: 6 }, "pawn", "red", "r-p2"],
      [{ x: 4, y: 6 }, "pawn", "red", "r-p3"],
      [{ x: 6, y: 6 }, "pawn", "red", "r-p4"],
      [{ x: 8, y: 6 }, "pawn", "red", "r-p5"],
      [{ x: 1, y: 7 }, "cannon", "red", "r-c1"],
      [{ x: 7, y: 7 }, "cannon", "red", "r-c2"],
      [{ x: 0, y: 9 }, "rook", "red", "r-r1"],
      [{ x: 1, y: 9 }, "knight", "red", "r-n1"],
      [{ x: 2, y: 9 }, "bishop", "red", "r-b1"],
      [{ x: 3, y: 9 }, "advisor", "red", "r-a1"],
      [{ x: 4, y: 9 }, "king", "red", "r-k"],
      [{ x: 5, y: 9 }, "advisor", "red", "r-a2"],
      [{ x: 6, y: 9 }, "bishop", "red", "r-b2"],
      [{ x: 7, y: 9 }, "knight", "red", "r-n2"],
      [{ x: 8, y: 9 }, "rook", "red", "r-r2"]
    ];

    pieces.forEach(([position, type, color, id]) => board.setPiece(position, { id, type, color }));
    return board;
  }

  clone(): Board {
    return new Board(this.squares, this.sideToMove, this.moveNumber, this.history);
  }

  getPiece(position: Position): Piece | null {
    this.assertInside(position);
    return this.squares[position.y][position.x];
  }

  setPiece(position: Position, piece: Piece | null): void {
    this.assertInside(position);
    this.squares[position.y][position.x] = piece ? { ...piece } : null;
  }

  isEmpty(position: Position): boolean {
    return this.getPiece(position) === null;
  }

  findPiecePosition(pieceId: string): Position | null {
    for (let y = 0; y < BOARD_HEIGHT; y += 1) {
      for (let x = 0; x < BOARD_WIDTH; x += 1) {
        if (this.squares[y][x]?.id === pieceId) {
          return { x, y };
        }
      }
    }

    return null;
  }

  findKing(color: Color): Position | null {
    return this.getPieces(color).find((entry) => entry.piece.type === "king")?.position ?? null;
  }

  getPieces(color?: Color): Array<{ piece: Piece; position: Position }> {
    const pieces: Array<{ piece: Piece; position: Position }> = [];

    for (let y = 0; y < BOARD_HEIGHT; y += 1) {
      for (let x = 0; x < BOARD_WIDTH; x += 1) {
        const piece = this.squares[y][x];

        if (piece && (!color || piece.color === color)) {
          pieces.push({ piece: { ...piece }, position: { x, y } });
        }
      }
    }

    return pieces;
  }

  applyMove(move: Move): MoveRecord {
    const piece = this.getPiece(move.from);

    if (!piece) {
      throw new Error(`No piece at ${move.from.x},${move.from.y}`);
    }

    const captured = this.getPiece(move.to);
    const record: MoveRecord = {
      move: {
        from: { ...move.from },
        to: { ...move.to }
      },
      from: { ...move.from },
      to: { ...move.to },
      piece: { ...piece },
      captured: captured ? { ...captured } : null,
      timestamp: Date.now(),
      previousSideToMove: this.sideToMove,
      previousMoveNumber: this.moveNumber
    };

    this.setPiece(move.to, piece);
    this.setPiece(move.from, null);
    this.sideToMove = oppositeColor(this.sideToMove);

    if (this.sideToMove === "red") {
      this.moveNumber += 1;
    }

    this.history.push(record);
    return record;
  }

  undoMove(record?: MoveRecord): MoveRecord {
    const entry = record ?? this.history.pop();

    if (!entry) {
      throw new Error("No move to undo");
    }

    this.setPiece(entry.move.from, entry.piece);
    this.setPiece(entry.move.to, entry.captured);
    this.sideToMove = entry.previousSideToMove;
    this.moveNumber = entry.previousMoveNumber;

    if (record) {
      const index = this.history.lastIndexOf(record);
      if (index >= 0) {
        this.history.splice(index, 1);
      }
    }

    return entry;
  }

  toSquares(): Square[][] {
    return cloneSquares(this.squares);
  }

  private assertInside(position: Position): void {
    if (!isInsideBoard(position)) {
      throw new Error(`Position out of board: ${position.x},${position.y}`);
    }
  }
}

function createEmptySquares(): Square[][] {
  return Array.from({ length: BOARD_HEIGHT }, () => Array.from<Square>({ length: BOARD_WIDTH }).fill(null));
}

function cloneSquares(squares: Square[][]): Square[][] {
  return squares.map((rank) => rank.map((piece) => (piece ? { ...piece } : null)));
}
