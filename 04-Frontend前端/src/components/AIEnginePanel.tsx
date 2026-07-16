import type { EngineConfig } from "../ai/engine.config";
import type { EngineAnalysisResult } from "../ai/EngineAdapter";
import type { EngineLogEntry, EngineRuntimeStatus } from "../ai/EngineRuntime";
import type { AnalysisState } from "../engine/AnalysisState";

interface AIEnginePanelProps {
  runtimeStatus: EngineRuntimeStatus;
  analysisStatus: AnalysisState["engineStatus"];
  config: EngineConfig;
  latestAnalysis?: EngineAnalysisResult | null;
  logs: EngineLogEntry[];
  onStart: () => void;
  onStop: () => void;
  onTestAnalysis: () => void;
  onRestartAnalysis: () => void;
}

export function AIEnginePanel({
  runtimeStatus,
  analysisStatus,
  config,
  latestAnalysis,
  logs,
  onStart,
  onStop,
  onTestAnalysis,
  onRestartAnalysis
}: AIEnginePanelProps) {
  const isBusy = analysisStatus === "starting" || analysisStatus === "calculating";
  const connected = runtimeStatus.running && (runtimeStatus.available ?? runtimeStatus.installed);
  const nnueStatus = resolveNnueStatus(runtimeStatus, logs);

  return (
    <section className="panel engine-control-panel">
      <div className="panel-header">
        <div>
          <span className="eyebrow">AI引擎控制</span>
          <h3>Pikafish</h3>
        </div>
        <span className={`engine-runtime-badge ${connected ? "running" : "stopped"}`}>
          {connected ? "已连接" : runtimeStatus.installed ? "已安装" : "未安装"}
        </span>
      </div>

      <div className="engine-runtime-grid">
        <span>连接</span>
        <strong>{connected ? "已连接" : "未连接"}</strong>
        <span>版本</span>
        <strong>{runtimeStatus.version || "unknown"}</strong>
        <span>NNUE状态</span>
        <strong>{nnueStatus}</strong>
        <span>路径</span>
        <code title={runtimeStatus.path}>{runtimeStatus.path || config.path}</code>
        <span>线程</span>
        <strong>{config.threads}</strong>
        <span>Hash</span>
        <strong>{config.hash} MB</strong>
        <span>Depth</span>
        <strong>{latestAnalysis?.depth ? `D${latestAnalysis.depth}` : config.depth}</strong>
        <span>Score</span>
        <strong>{latestAnalysis?.evaluation ?? "等待AI"}</strong>
        <span>NPS</span>
        <strong>{latestAnalysis?.nps ? `${formatLargeNumber(latestAnalysis.nps)}/s` : "等待AI"}</strong>
        <span>Hash使用</span>
        <strong>{latestAnalysis?.hashfull ? formatHashUsage(latestAnalysis.hashfull) : "等待AI"}</strong>
        <span>思考时间</span>
        <strong>{config.moveTimeMs} ms</strong>
        <span>MultiPV</span>
        <strong>{config.multiPV}</strong>
        <span>PV主变化</span>
        <code title={latestAnalysis?.principalVariation.join(" ")}>{latestAnalysis?.principalVariation.join(" ") || "等待AI"}</code>
        <span>分析状态</span>
        <strong>{engineStatusText(analysisStatus)}</strong>
        <span>运行状态</span>
        <strong>{runtimeStatus.running ? "运行中" : "未运行"}</strong>
        <span>错误</span>
        <code title={runtimeStatus.error}>{runtimeStatus.error || "无"}</code>
      </div>

      <div className="engine-control-actions">
        <button type="button" onClick={onStart} disabled={runtimeStatus.running}>
          启动
        </button>
        <button type="button" onClick={onStop} disabled={!runtimeStatus.running && !isBusy}>
          停止
        </button>
        <button type="button" onClick={onTestAnalysis} disabled={isBusy}>
          测试分析
        </button>
        <button type="button" onClick={onRestartAnalysis}>
          重启分析
        </button>
      </div>

      <div className="engine-log-header">
        <span className="eyebrow">UCI日志</span>
        <strong>{logs.length}</strong>
      </div>
      <div className="engine-log-list" aria-label="UCI通信日志">
        {logs.length === 0 ? (
          <p>等待UCI通信。测试分析会发送 uci、isready、position fen 和 go depth。</p>
        ) : (
          logs.map((entry, index) => (
            <div key={`${entry.timestamp}-${index}`} className={`engine-log-entry ${entry.direction}`}>
              <span>{directionText(entry.direction)}</span>
              <code>{entry.message}</code>
            </div>
          ))
        )}
      </div>
    </section>
  );
}

function resolveNnueStatus(runtimeStatus: EngineRuntimeStatus, logs: EngineLogEntry[]): string {
  const source = `${runtimeStatus.version} ${logs.map((log) => log.message).join(" ")}`.toLowerCase();

  if (source.includes("nnue")) {
    return "已加载";
  }

  if (runtimeStatus.running) {
    return "待确认";
  }

  return runtimeStatus.installed ? "未运行" : "未安装";
}

function formatLargeNumber(value: number): string {
  return new Intl.NumberFormat("zh-CN", { maximumFractionDigits: 0 }).format(value);
}

function formatHashUsage(hashfull: number): string {
  return `${(hashfull / 10).toFixed(1)}%`;
}

function engineStatusText(status: AnalysisState["engineStatus"]): string {
  const labels: Record<AnalysisState["engineStatus"], string> = {
    idle: "待机",
    starting: "启动中",
    calculating: "计算中",
    completed: "完成",
    error: "异常"
  };

  return labels[status];
}

function directionText(direction: EngineLogEntry["direction"]): string {
  const labels: Record<EngineLogEntry["direction"], string> = {
    send: "发送",
    receive: "返回",
    status: "状态",
    error: "错误"
  };

  return labels[direction];
}
