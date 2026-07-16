import type { AnalysisSnapshot } from "../types";

interface AIAnalysisProps {
  analysis: AnalysisSnapshot;
}

export function AIAnalysis({ analysis }: AIAnalysisProps) {
  return (
    <aside className="analysis-panel">
      <section className="panel score-panel">
        <span className="eyebrow">AI评分</span>
        <strong>{analysis.score}</strong>
        <p>模拟局面评估：红方保持中路主动权。</p>
      </section>

      <section className="panel">
        <span className="eyebrow">最佳走法</span>
        <h3>{analysis.bestMove}</h3>
        <p>建议优先占据中线，保持子力协调。</p>
      </section>

      <div className="analysis-metrics">
        <section className="metric-card">
          <span>搜索深度</span>
          <strong>Depth {analysis.depth}</strong>
        </section>
        <section className="metric-card">
          <span>思考时间</span>
          <strong>{analysis.thinkingTime}</strong>
        </section>
      </div>

      <section className="panel">
        <div className="panel-header">
          <div>
            <span className="eyebrow">PV变化</span>
            <h3>候选路线</h3>
          </div>
          <span className="engine-badge">{analysis.engineStatus}</span>
        </div>

        <div className="pv-lines">
          {analysis.pvLines.map((line) => (
            <div key={line.rank} className="pv-line">
              <span className="pv-rank">{line.rank}</span>
              <div>
                <strong>{line.move}</strong>
                <p>{line.pv}</p>
              </div>
              <span className="pv-score">{line.score}</span>
            </div>
          ))}
        </div>
      </section>
    </aside>
  );
}
