import { useMemo, useState, type CSSProperties, type MouseEvent } from "react";
import type { BoardPoint, ChessPiece, MoveRecord } from "../types";
import {
  clampBoardPoint,
  createBoardLines,
  getLastMoveHighlight,
  getPiecePositions,
  gridX,
  gridY
} from "../utils/boardModel";

interface ChessBoardProps {
  pieces: ChessPiece[];
  moves: MoveRecord[];
  currentMoveIndex: number;
  showCoordinates?: boolean;
  onFeedback: (message: string) => void;
}

export function ChessBoard({
  pieces,
  moves,
  currentMoveIndex,
  showCoordinates = true,
  onFeedback
}: ChessBoardProps) {
  const boardLines = useMemo(createBoardLines, []);
  const positions = useMemo(
    () => getPiecePositions(pieces, moves, currentMoveIndex),
    [pieces, moves, currentMoveIndex]
  );
  const lastMove = getLastMoveHighlight(moves, currentMoveIndex);
  const [selectedPieceId, setSelectedPieceId] = useState<string | null>(null);
  const selected = positions.find((item) => item.piece.id === selectedPieceId);

  function handlePieceClick(piece: ChessPiece, event: MouseEvent<HTMLButtonElement>) {
    event.stopPropagation();
    setSelectedPieceId(piece.id);
    onFeedback(`已选中${piece.side === "red" ? "红方" : "黑方"} ${piece.name}（编号 ${piece.code}）`);
  }

  function handleBoardClick(event: MouseEvent<HTMLDivElement>) {
    if (!selected) {
      onFeedback("请先点击棋子进行选中");
      return;
    }

    const clickedPoint = getBoardPointFromClick(event);
    const point = clampBoardPoint(clickedPoint);
    onFeedback(`模拟移动：${selected.piece.name} -> ${point.x},${point.y}`);
    setSelectedPieceId(null);
  }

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

        {selected && renderMoveHints(selected.position)}

        {positions.map(({ piece, position }) => (
          <button
            type="button"
            key={piece.id}
            className={`piece ${piece.side} ${selectedPieceId === piece.id ? "selected" : ""}`}
            style={{ "--x": position.x, "--y": position.y } as CSSProperties}
            onClick={(event) => handlePieceClick(piece, event)}
            aria-label={`${piece.side === "red" ? "红方" : "黑方"}${piece.name}${piece.code}`}
          >
            <span className="piece-code">{piece.code}</span>
            <span className="piece-name">{piece.name}</span>
          </button>
        ))}
      </div>
    </div>
  );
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

function renderMoveHints(position: BoardPoint) {
  const hints = [
    { x: position.x, y: position.y - 1 },
    { x: position.x + 1, y: position.y },
    { x: position.x - 1, y: position.y }
  ].map(clampBoardPoint).filter((hint) => hint.x !== position.x || hint.y !== position.y);

  return hints.map((hint) => (
    <span
      key={`${hint.x}-${hint.y}`}
      className="move-hint"
      style={{ "--x": hint.x, "--y": hint.y } as CSSProperties}
    />
  ));
}

function getBoardPointFromClick(event: MouseEvent<HTMLDivElement>): BoardPoint {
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

export function getPieceGridStyle(point: BoardPoint): CSSProperties {
  return {
    left: `${gridX(point.x)}%`,
    top: `${gridY(point.y)}%`
  };
}
