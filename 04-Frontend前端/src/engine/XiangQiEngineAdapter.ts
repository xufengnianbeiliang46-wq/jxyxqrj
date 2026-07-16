import {
  XiangqiEngine,
  type BoardCell,
  type BoardState,
  type Color,
  type Move,
  type MoveRecord,
  type Piece,
  type PieceType,
  type Position
} from "../../../06-AI引擎/src/index";

export interface MoveResult {
  success: boolean;
  state: BoardState;
  record?: MoveRecord;
  error?: string;
}

export class XiangQiEngineAdapter {
  private engine: XiangqiEngine;

  constructor(fen?: string) {
    this.engine = fen ? XiangqiEngine.fromFEN(fen) : new XiangqiEngine();
  }

  getBoardState(): BoardState {
    return this.engine.getBoardState();
  }

  getLegalMoves(position: Position): Move[] {
    return this.engine.getLegalMoves(position);
  }

  makeMove(from: Position, to: Position): MoveResult {
    try {
      const record = this.engine.makeMove({ from, to });
      return {
        success: true,
        record,
        state: this.getBoardState()
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : "非法移动",
        state: this.getBoardState()
      };
    }
  }

  undoMove(): MoveResult {
    const record = this.engine.undoMove();

    return {
      success: Boolean(record),
      record: record ?? undefined,
      error: record ? undefined : "没有可撤销的棋步",
      state: this.getBoardState()
    };
  }

  isCheck(color?: Color): boolean {
    return this.engine.isCheck(color);
  }

  isGameOver(): boolean {
    return this.engine.isGameOver();
  }

  loadFEN(fen: string): BoardState {
    this.engine.loadFEN(fen);
    return this.getBoardState();
  }

  replayMoves(initialFen: string, records: MoveRecord[]): BoardState {
    this.engine.loadFEN(initialFen);

    for (const record of records) {
      const result = this.makeMove(record.from, record.to);

      if (!result.success) {
        throw new Error(result.error ?? "棋谱恢复失败");
      }
    }

    return this.getBoardState();
  }
}

export function formatPosition(position: Position): string {
  return `${position.x},${position.y}`;
}

export function pieceTypeLabel(type: PieceType): string {
  const labels: Record<PieceType, string> = {
    king: "将",
    advisor: "士",
    bishop: "象",
    knight: "马",
    rook: "车",
    cannon: "炮",
    pawn: "兵"
  };

  return labels[type];
}

export function pieceColorLabel(color: Color): string {
  return color === "red" ? "红方" : "黑方";
}

export function pieceDisplayName(piece: Piece): string {
  return `${pieceColorLabel(piece.color)}${pieceTypeLabel(piece.type)}`;
}

export type { BoardCell, BoardState, Color, Move, MoveRecord, Piece, PieceType, Position };
