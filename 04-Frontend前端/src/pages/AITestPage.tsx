import type { EngineConfig } from "../ai/engine.config";
import type { EngineRuntimeStatus } from "../ai/EngineRuntime";
import type { AnalysisState } from "../engine/AnalysisState";

interface AITestPageProps {
  testFen: string;
  runtimeStatus: EngineRuntimeStatus;
  config: EngineConfig;
  analysis: AnalysisState;
  onRunTestPosition: () => void;
  onStopAnalysis: () => void;
}

export function AITestPage({ testFen, runtimeStatus, config, analysis, onRunTestPosition, onStopAnalysis }: AITestPageProps) {
  const isBusy = analysis.engineStatus === "starting" || analysis.engineStatus === "calculating";

  return (
    <section className="ai-test-page">
      <div className="panel ai-test-toolbar">
        <div>
          <span className="eyebrow">真实引擎联调</span>
          <h2>Pikafish 测试局面</h2>
          <p>自动加载测试 FEN，通过 Electron IPC 调用本地 Pikafish，并把 UCI 返回写回 AI 分析面板。</p>
        </div>
        <div className="ai-test-actions">
          <button type="button" onClick={onRunTestPosition} disabled={isBusy}>
            测试局面
          </button>
          <button type="button" onClick={onStopAnalysis} disabled={!isBusy && !runtimeStatus.running}>
            停止
          </button>
        </div>
      </div>

      <div className="ai-test-grid">
        <section className="panel">
          <span className="eyebrow">引擎状态</span>
          <div className="position-facts">
            <span>安装状态</span>
            <strong>{runtimeStatus.installed ? "已安装" : "未安装AI引擎"}</strong>
            <span>运行状态</span>
            <strong>{runtimeStatus.running ? "运行中" : "未运行"}</strong>
            <span>版本</span>
            <strong>{runtimeStatus.version}</strong>
            <span>Depth</span>
            <strong>{config.depth}</strong>
            <span>思考时间</span>
            <strong>{config.moveTimeMs} ms</strong>
            <span>线程</span>
            <strong>{config.threads}</strong>
            <span>Hash</span>
            <strong>{config.hash} MB</strong>
          </div>
        </section>

        <section className="panel">
          <span className="eyebrow">测试FEN</span>
          <code className="fen-block">{testFen}</code>
          <p>{runtimeStatus.installed ? "点击测试局面后将发送 position fen 与 go depth 10。" : "请先放置 engines/pikafish.exe。"}</p>
        </section>

        <section className="panel">
          <span className="eyebrow">实时结果</span>
          <div className="position-facts">
            <span>状态</span>
            <strong>{analysis.engineStatus}</strong>
            <span>深度</span>
            <strong>{analysis.depth ?? "等待"}</strong>
            <span>评分</span>
            <strong>{analysis.evaluation ?? "等待"}</strong>
            <span>节点</span>
            <strong>{analysis.nodes ?? "等待"}</strong>
            <span>NPS</span>
            <strong>{analysis.nps ?? "等待"}</strong>
            <span>最佳走法</span>
            <strong>{analysis.bestMove ?? "等待"}</strong>
          </div>
        </section>
      </div>
    </section>
  );
}
