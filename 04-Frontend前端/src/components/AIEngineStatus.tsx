import type { EngineConfig } from "../ai/engine.config";
import type { EngineLogEntry, EngineRuntimeStatus } from "../ai/EngineRuntime";
import type { AnalysisState } from "../engine/AnalysisState";

interface AIEngineStatusProps {
  runtimeStatus: EngineRuntimeStatus;
  analysisStatus: AnalysisState["engineStatus"];
  config: EngineConfig;
  logs: EngineLogEntry[];
}

export function AIEngineStatus({ runtimeStatus, analysisStatus, config, logs }: AIEngineStatusProps) {
  const connected = runtimeStatus.running && (runtimeStatus.available ?? runtimeStatus.installed);

  return (
    <section className="panel engine-status-panel">
      <div className="panel-header">
        <div>
          <span className="eyebrow">AI引擎资源</span>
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
        <span>线程</span>
        <strong>{config.threads}</strong>
        <span>Hash</span>
        <strong>{config.hash} MB</strong>
        <span>Depth</span>
        <strong>{config.depth}</strong>
        <span>思考时间</span>
        <strong>{config.moveTimeMs} ms</strong>
        <span>MultiPV</span>
        <strong>{config.multiPV}</strong>
        <span>分析状态</span>
        <strong>{engineStatusText(analysisStatus)}</strong>
        <span>运行状态</span>
        <strong>{runtimeStatus.running ? "运行中" : "未运行"}</strong>
        <span>路径</span>
        <code title={runtimeStatus.path}>{runtimeStatus.path || config.path}</code>
        <span>错误</span>
        <code title={runtimeStatus.error}>{runtimeStatus.error || "无"}</code>
      </div>

      <div className="engine-log-header">
        <span className="eyebrow">UCI日志</span>
        <strong>{logs.length}</strong>
      </div>
      <div className="engine-log-list" aria-label="UCI通信日志">
        {logs.length === 0 ? (
          <p>等待UCI通信。开始分析后会显示 uci、isready、position、go depth、info 和 bestmove。</p>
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
