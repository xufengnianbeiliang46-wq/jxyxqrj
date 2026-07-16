import { Board } from "./board.js";
import { loadFEN, serializeFEN } from "./fen.js";
import { executeMove, generateLegalMoves, undoMove as undoBoardMove } from "./move.js";
import { isCheckmate, isInCheck } from "./rules.js";
import type { BoardCell, BoardState, Color, Move, MoveRecord, Position } from "./types.js";
import { BOARD_HEIGHT, BOARD_WIDTH, oppositeColor, samePosition } from "./utils.js";

export interface EngineOptions {
  fen?: string;
  board?: Board;
}

export class XiangqiEngine {
  private board: Board;

  constructor(options: EngineOptions = {}) {
    if (options.board) {
      this.board = options.board.clone();
      return;
    }

    this.board = options.fen ? loadFEN(options.fen) : Board.initial();
  }

  static fromFEN(fen: string): XiangqiEngine {
    return new XiangqiEngine({ fen });
  }

  getLegalMoves(from?: Position): Move[] {
    const moves = generateLegalMoves(this.board, this.board.sideToMove);

    if (!from) {
      return moves;
    }

    const piece = this.board.getPiece(from);

    if (!piece || piece.color !== this.board.sideToMove) {
      return [];
    }

    return moves.filter((move) => samePosition(move.from, from));
  }

  makeMove(move: Move): MoveRecord {
    const fenBefore = this.getFEN();
    const record = executeMove(this.board, move);
    record.fenBefore = fenBefore;
    record.fenAfter = this.getFEN();
    return record;
  }

  undoMove(): MoveRecord | null {
    if (this.board.history.length === 0) {
      return null;
    }

    return undoBoardMove(this.board);
  }

  getBoardState(): BoardState {
    const redInCheck = isInCheck(this.board, "red");
    const blackInCheck = isInCheck(this.board, "black");
    const gameOver = this.isGameOver();
    const winner = gameOver ? oppositeColor(this.board.sideToMove) : null;

    return {
      currentPlayer: this.board.sideToMove,
      moveNumber: this.board.moveNumber,
      fen: this.getFEN(),
      board: this.createBoardSnapshot(),
      history: this.board.history.map(cloneMoveRecord),
      inCheck: {
        red: redInCheck,
        black: blackInCheck
      },
      gameOver,
      winner
    };
  }

  isCheck(color: Color = this.board.sideToMove): boolean {
    return isInCheck(this.board, color);
  }

  isGameOver(): boolean {
    return isCheckmate(this.board, this.board.sideToMove) || generateLegalMoves(this.board, this.board.sideToMove).length === 0;
  }

  getFEN(): string {
    return serializeFEN(this.board);
  }

  loadFEN(fen: string): void {
    this.board = loadFEN(fen);
  }

  getCurrentPlayer(): Color {
    return this.board.sideToMove;
  }

  private createBoardSnapshot(): BoardCell[][] {
    const snapshot: BoardCell[][] = [];

    for (let y = 0; y < BOARD_HEIGHT; y += 1) {
      const row: BoardCell[] = [];

      for (let x = 0; x < BOARD_WIDTH; x += 1) {
        const piece = this.board.getPiece({ x, y });
        row.push({
          position: { x, y },
          piece: piece ? { ...piece } : null
        });
      }

      snapshot.push(row);
    }

    return snapshot;
  }
}

function cloneMoveRecord(record: MoveRecord): MoveRecord {
  return {
    move: {
      from: { ...record.move.from },
      to: { ...record.move.to }
    },
    from: { ...record.from },
    to: { ...record.to },
    piece: { ...record.piece },
    captured: record.captured ? { ...record.captured } : null,
    timestamp: record.timestamp,
    previousSideToMove: record.previousSideToMove,
    previousMoveNumber: record.previousMoveNumber,
    fenBefore: record.fenBefore,
    fenAfter: record.fenAfter
  };
}
