import { formatPosition, pieceDisplayName, type MoveRecord } from "../engine/XiangQiEngineAdapter";
import { moveRecordToNotation } from "../game/MoveNotation";

interface MoveListProps {
  records: MoveRecord[];
  onUndo: () => void;
  onSaveGame: () => void;
  onLoadGame: () => void;
  canLoadGame: boolean;
}

export function MoveList({ records, onUndo, onSaveGame, onLoadGame, canLoadGame }: MoveListProps) {
  return (
    <section className="move-list panel">
      <div className="panel-header">
        <div>
          <span className="eyebrow">棋谱</span>
          <h3>当前走法</h3>
        </div>
        <div className="move-controls">
          <button type="button" onClick={onSaveGame}>
            保存棋谱
          </button>
          <button type="button" onClick={onLoadGame} disabled={!canLoadGame}>
            加载棋谱
          </button>
          <button type="button" onClick={onUndo} disabled={records.length === 0}>
            撤销
          </button>
        </div>
      </div>

      <div className="move-items">
        {records.length === 0 ? (
          <div className="empty-record">暂无棋步，选择棋子开始走棋。</div>
        ) : (
          records.map((record, index) => (
            <div key={`${record.timestamp}-${index}`} className="move-item active">
              <span className="move-index">{index + 1}</span>
              <span className={`side-dot ${record.piece.color}`} />
              <span className="move-notation">{moveRecordToNotation(record)}</span>
              <span className="move-details">
                {formatPosition(record.from)} → {formatPosition(record.to)}
              </span>
              <span className="capture-tag">{record.captured ? `吃 ${pieceDisplayName(record.captured)}` : "未吃子"}</span>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
