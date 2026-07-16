import type { AnalysisState } from "../engine/AnalysisState";
import { pieceDisplayName } from "../engine/XiangQiEngineAdapter";

interface AIAnalysisProps {
  analysis: AnalysisState;
  onStartReview?: () => void;
}

export function AIAnalysis({ analysis, onStartReview }: AIAnalysisProps) {
  return (
    <aside className="analysis-panel">
      <section className="panel score-panel waiting-panel">
        <span className="eyebrow">AI分析状态</span>
        <strong>{analysis.evaluation ?? analysis.statusText}</strong>
        <p>{analysis.bestMove ? `最佳走法：${analysis.bestMove}` : "等待Pikafish返回评分、最佳走法和PV。未连接引擎时使用规则状态。"}</p>
        {onStartReview ? (
          <button type="button" className="analysis-action-button" onClick={onStartReview} disabled={analysis.moveCount === 0}>
            开始复盘
          </button>
        ) : null}
      </section>

      <section className="panel">
        <span className="eyebrow">当前局面</span>
        <div className="position-facts">
          <span>当前玩家</span>
          <strong>{analysis.currentPlayer === "red" ? "红方" : "黑方"}</strong>
          <span>红方棋子</span>
          <strong>{analysis.pieceCounts.red}</strong>
          <span>黑方棋子</span>
          <strong>{analysis.pieceCounts.black}</strong>
          <span>已走步数</span>
          <strong>{analysis.moveCount}</strong>
          <span>将军状态</span>
          <strong>{analysis.isCheck ? `${analysis.checkedPlayer === "red" ? "红方" : "黑方"}被将军` : "无"}</strong>
          <span>棋局状态</span>
          <strong>{analysis.isGameOver ? "已结束" : "进行中"}</strong>
        </div>
      </section>

      <div className="analysis-metrics">
        <section className="metric-card">
          <span>AI评分</span>
          <strong>{analysis.evaluation ?? "等待AI"}</strong>
        </section>
        <section className="metric-card">
          <span>最佳走法</span>
          <strong>{analysis.bestMove ?? "等待AI"}</strong>
        </section>
        <section className="metric-card">
          <span>搜索深度</span>
          <strong>{analysis.depth === null ? "等待AI" : `Depth ${analysis.depth}`}</strong>
        </section>
        <section className="metric-card">
          <span>思考时间</span>
          <strong>{analysis.thinkingTime ?? "等待AI"}</strong>
        </section>
      </div>

      <section className="panel">
        <div className="panel-header">
          <div>
            <span className="eyebrow">PV变化</span>
            <h3>{analysis.principalVariation.length > 0 ? "候选路线" : "等待AI分析"}</h3>
          </div>
          <span className="engine-badge">{analysis.source}</span>
        </div>

        {analysis.principalVariation.length === 0 ? (
          <p>规则引擎已提供局面状态。连接 Pikafish 后，这里会显示真实 PV 变化。</p>
        ) : (
          <div className="pv-lines">
            {analysis.principalVariation.map((line) => (
              <div key={line.rank} className="pv-line">
                <span className="pv-rank">{line.rank}</span>
                <div>
                  <strong>{line.source}</strong>
                  <p>{line.moves.join(" ")}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="panel">
        <span className="eyebrow">最近走子</span>
        <p>{analysis.lastMovePiece ? `${pieceDisplayName(analysis.lastMovePiece)} 已完成走子。` : "暂无走子记录。"}</p>
      </section>
    </aside>
  );
}
