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
        <p>
          {analysis.engineStatus === "calculating"
            ? `实时思考中：${analysis.depth ? `Depth ${analysis.depth}` : "等待深度"}，${analysis.nodes ? `${formatLargeNumber(analysis.nodes)} nodes` : "等待节点"}`
            : analysis.bestMove
              ? `最佳走法：${analysis.bestMove}`
              : "等待Pikafish返回评分、最佳走法和PV。未连接引擎时使用规则状态。"}
        </p>
        {onStartReview ? (
          <button type="button" className="analysis-action-button" onClick={onStartReview} disabled={analysis.moveCount === 0}>
            开始复盘
          </button>
        ) : null}
      </section>

      <section className="panel">
        <span className="eyebrow">当前局面</span>
        <div className="position-facts">
          <span>引擎状态</span>
          <strong>{engineStatusLabel(analysis.engineStatus)}</strong>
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
          <span>引擎名称</span>
          <strong>Pikafish</strong>
        </section>
        <section className="metric-card">
          <span>NNUE状态</span>
          <strong>{analysis.source === "pikafish" ? "已启用" : "等待引擎"}</strong>
        </section>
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
          <span>节点数</span>
          <strong>{analysis.nodes === null ? "等待AI" : formatLargeNumber(analysis.nodes)}</strong>
        </section>
        <section className="metric-card">
          <span>NPS</span>
          <strong>{analysis.nps === null ? "等待AI" : `${formatLargeNumber(analysis.nps)}/s`}</strong>
        </section>
        <section className="metric-card">
          <span>Hash使用</span>
          <strong>{analysis.hashUsage ?? "等待AI"}</strong>
        </section>
        <section className="metric-card">
          <span>配置深度</span>
          <strong>Depth {analysis.configuredDepth}</strong>
        </section>
        <section className="metric-card">
          <span>CPU线程</span>
          <strong>{analysis.engineThreads}</strong>
        </section>
        <section className="metric-card">
          <span>Hash大小</span>
          <strong>{analysis.engineHash} MB</strong>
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
                  <strong>{line.score ?? line.source}</strong>
                  <p>{line.moves.join(" ")}</p>
                </div>
                <span className="pv-score">{line.depth ? `D${line.depth}` : ""}</span>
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

function formatLargeNumber(value: number): string {
  return new Intl.NumberFormat("zh-CN", { maximumFractionDigits: 0 }).format(value);
}

function engineStatusLabel(status: AnalysisState["engineStatus"]): string {
  const labels: Record<AnalysisState["engineStatus"], string> = {
    idle: "待机",
    starting: "启动中",
    calculating: "计算中",
    completed: "完成",
    error: "异常"
  };

  return labels[status];
}
