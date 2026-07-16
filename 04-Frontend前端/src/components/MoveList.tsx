import type { MoveRecord } from "../types";

interface MoveListProps {
  moves: MoveRecord[];
  currentMoveIndex: number;
  onMoveSelect: (index: number) => void;
  onPrevious: () => void;
  onNext: () => void;
}

export function MoveList({ moves, currentMoveIndex, onMoveSelect, onPrevious, onNext }: MoveListProps) {
  return (
    <section className="move-list panel">
      <div className="panel-header">
        <div>
          <span className="eyebrow">棋谱</span>
          <h3>当前走法</h3>
        </div>
        <div className="move-controls">
          <button type="button" onClick={onPrevious} disabled={currentMoveIndex < 0}>
            上一步
          </button>
          <button type="button" onClick={onNext} disabled={currentMoveIndex >= moves.length - 1}>
            下一步
          </button>
        </div>
      </div>

      <div className="move-items">
        {moves.map((move, index) => (
          <button
            type="button"
            key={move.id}
            className={`move-item ${index === currentMoveIndex ? "active" : ""}`}
            onClick={() => onMoveSelect(index)}
          >
            <span className="move-index">{move.index}</span>
            <span className={`side-dot ${move.side}`} />
            <span className="move-notation">{move.notation}</span>
            <span className="move-score">{move.evaluation > 0 ? `+${move.evaluation}` : move.evaluation}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
