import { useMemo, type CSSProperties, type MouseEvent } from "react";
import type { BoardCell, MoveRecord, Piece, Position } from "../engine/XiangQiEngineAdapter";
import { pieceTypeLabel } from "../engine/XiangQiEngineAdapter";
import { clampBoardPoint, createBoardLines, gridX, gridY } from "../utils/boardModel";

interface ChessBoardProps {
  board: BoardCell[][];
  currentPlayer: Piece["color"];
  legalMoves: Position[];
  recommendedMove?: { from: Position; to: Position } | null;
  isAiThinking?: boolean;
  selectedPosition: Position | null;
  lastMove: MoveRecord | null;
  showCoordinates?: boolean;
  onPointClick: (position: Position, piece: Piece | null) => void;
}

export function ChessBoard({
  board,
  currentPlayer,
  legalMoves,
  recommendedMove,
  isAiThinking = false,
  selectedPosition,
  lastMove,
  showCoordinates = true,
  onPointClick
}: ChessBoardProps) {
  const boardLines = useMemo(createBoardLines, []);

  function handleBoardClick(event: MouseEvent<HTMLDivElement>) {
    const clickedPoint = getBoardPointFromClick(event);
    const point = clampBoardPoint(clickedPoint);
    const cell = board[point.y]?.[point.x];
    onPointClick(point, cell?.piece ?? null);
  }

  function handlePieceClick(position: Position, piece: Piece, event: MouseEvent<HTMLButtonElement>) {
    event.stopPropagation();
    onPointClick(position, piece);
  }

  const pieces = board.flat().filter((cell) => cell.piece);

  return (
    <div className="chess-board-shell">
      {showCoordinates && <CoordinateLayer />}

      <div className="chess-board" onClick={handleBoardClick} aria-label="中国象棋棋盘">
        {boardLines.map((line, index) => (
          <span
            key={`${line.type}-${index}`}
            className={`board-line ${line.type}`}
            style={{
              left: `${line.left}%`,
              top: `${line.top}%`,
              width: line.width ? `${line.width}%` : undefined,
              height: line.height ? `${line.height}%` : undefined,
              transform:
                line.type === "diagonal" ? `translateY(-1px) rotate(${line.angle ?? 0}deg)` : undefined
            }}
          />
        ))}

        <div className="board-river">
          <span>楚河</span>
          <span>汉界</span>
        </div>

        {lastMove && (
          <>
            <span
              className="last-move-point from"
              style={{ "--x": lastMove.from.x, "--y": lastMove.from.y } as CSSProperties}
            />
            <span
              className="last-move-point to"
              style={{ "--x": lastMove.to.x, "--y": lastMove.to.y } as CSSProperties}
            />
          </>
        )}

        {legalMoves.map((move) => (
          <span
            key={`${move.x}-${move.y}`}
            className={`move-hint ${board[move.y]?.[move.x]?.piece ? "capture" : ""}`}
            style={{ "--x": move.x, "--y": move.y } as CSSProperties}
          />
        ))}

        {recommendedMove ? (
          <span
            className={`ai-recommend-arrow ${isAiThinking ? "thinking" : ""}`}
            style={createArrowStyle(recommendedMove.from, recommendedMove.to)}
            aria-hidden="true"
          />
        ) : null}

        {pieces.map(({ piece, position }) => (
          <button
            type="button"
            key={piece!.id}
            className={`piece ${piece!.color} ${isSamePosition(selectedPosition, position) ? "selected" : ""} ${
              piece!.color !== currentPlayer ? "inactive" : ""
            }`}
            style={{ "--x": position.x, "--y": position.y } as CSSProperties}
            onClick={(event) => handlePieceClick(position, piece!, event)}
            aria-label={`${piece!.color === "red" ? "红方" : "黑方"}${pieceTypeLabel(piece!.type)}${piece!.id}`}
          >
            <span className="piece-code" title={piece!.id}>{formatPieceCode(piece!)}</span>
            <span className="piece-name">{pieceTypeLabel(piece!.type)}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

export function formatPieceCode(piece: Piece): string {
  if (/^[rb]-[a-z]\d+$/.test(piece.id)) {
    return piece.id;
  }

  const typeCodes: Record<Piece["type"], string> = {
    king: "k",
    advisor: "a",
    bishop: "b",
    knight: "n",
    rook: "r",
    cannon: "c",
    pawn: "p"
  };
  const sequence = /(?:^|[-_])(\d+)$/.exec(piece.id)?.[1] ?? "";
  return `${piece.color === "red" ? "r" : "b"}-${typeCodes[piece.type]}${sequence}`;
}

function CoordinateLayer() {
  return (
    <>
      <div className="board-coordinates files">
        {Array.from({ length: 9 }, (_, index) => (
          <span key={index}>{index + 1}</span>
        ))}
      </div>
      <div className="board-coordinates ranks">
        {Array.from({ length: 10 }, (_, index) => (
          <span key={index}>{index}</span>
        ))}
      </div>
    </>
  );
}

function getBoardPointFromClick(event: MouseEvent<HTMLDivElement>): Position {
  const rect = event.currentTarget.getBoundingClientRect();
  const padX = rect.width * 0.08;
  const padY = rect.height * 0.07;
  const gridWidth = rect.width - padX * 2;
  const gridHeight = rect.height - padY * 2;

  return {
    x: Math.round((event.clientX - rect.left - padX) / (gridWidth / 8)),
    y: Math.round((event.clientY - rect.top - padY) / (gridHeight / 9))
  };
}

export function getPieceGridStyle(point: Position): CSSProperties {
  return {
    left: `${gridX(point.x)}%`,
    top: `${gridY(point.y)}%`
  };
}

function isSamePosition(a: Position | null, b: Position): boolean {
  return Boolean(a && a.x === b.x && a.y === b.y);
}

function createArrowStyle(from: Position, to: Position): CSSProperties {
  const fromX = gridX(from.x);
  const fromY = gridY(from.y);
  const toX = gridX(to.x);
  const toY = gridY(to.y);
  const dx = toX - fromX;
  const dy = toY - fromY;
  const length = Math.sqrt(dx * dx + dy * dy);
  const angle = Math.atan2(dy, dx) * 180 / Math.PI;

  return {
    "--from-x": `${fromX}%`,
    "--from-y": `${fromY}%`,
    "--arrow-length": `${length}%`,
    "--arrow-angle": `${angle}deg`
  } as CSSProperties;
}
