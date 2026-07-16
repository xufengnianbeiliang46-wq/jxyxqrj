import type { EngineRuntimeStatus } from "../ai/EngineRuntime";

interface EngineSetupPageProps {
  runtimeStatus: EngineRuntimeStatus;
  verificationStatus: EngineRuntimeStatus | null;
  onInstall: () => void;
  onUpdate: () => void;
  onVerify: () => void;
  onRefresh: () => void;
}

export function EngineSetupPage({
  runtimeStatus,
  verificationStatus,
  onInstall,
  onUpdate,
  onVerify,
  onRefresh
}: EngineSetupPageProps) {
  return (
    <section className="engine-setup-page">
      <div className="panel engine-setup-toolbar">
        <div>
          <span className="eyebrow">AI引擎安装向导</span>
          <h2>{runtimeStatus.installed ? "Pikafish已安装" : "AI引擎未安装"}</h2>
          <p>选择本机 `pikafish.exe`，软件会复制到项目运行目录 `engines/pikafish.exe`，随后验证 UCI 通信。</p>
        </div>
        <div className="engine-setup-actions">
          <button type="button" onClick={onInstall}>
            选择exe文件
          </button>
          <button type="button" onClick={onUpdate}>
            更新引擎
          </button>
          <button type="button" onClick={onVerify} disabled={!runtimeStatus.installed}>
            验证UCI
          </button>
          <button type="button" onClick={onRefresh}>
            刷新
          </button>
        </div>
      </div>

      <div className="engine-setup-grid">
        <section className="panel">
          <span className="eyebrow">安装状态</span>
          <div className="position-facts">
            <span>状态</span>
            <strong>{runtimeStatus.installed ? "已安装" : "AI引擎未安装"}</strong>
            <span>路径</span>
            <code title={runtimeStatus.path}>{runtimeStatus.path || "engines/pikafish.exe"}</code>
            <span>版本</span>
            <strong>{runtimeStatus.version || "unknown"}</strong>
            <span>运行</span>
            <strong>{runtimeStatus.running ? "运行中" : "未运行"}</strong>
            <span>提示</span>
            <strong>{runtimeStatus.message ?? (runtimeStatus.installed ? "可启动" : "请选择 pikafish.exe")}</strong>
          </div>
        </section>

        <section className="panel">
          <span className="eyebrow">UCI通信验证</span>
          <div className="position-facts">
            <span>验证结果</span>
            <strong>{verificationStatus ? (verificationStatus.ok ? "通过" : "失败") : "未验证"}</strong>
            <span>uciok</span>
            <strong>{verificationStatus?.uciOk ? "收到" : "等待"}</strong>
            <span>readyok</span>
            <strong>{verificationStatus?.readyOk ? "收到" : "等待"}</strong>
            <span>版本</span>
            <strong>{verificationStatus?.version ?? runtimeStatus.version}</strong>
            <span>说明</span>
            <strong>{verificationStatus?.message ?? "点击验证UCI后发送 uci 与 isready"}</strong>
          </div>
        </section>

        <section className="panel">
          <span className="eyebrow">目录说明</span>
          <code className="fen-block">engines/pikafish.exe</code>
          <p>开发环境优先检测项目根目录的 engines 目录；生产安装包会检测 resources/engines/pikafish.exe。</p>
        </section>
      </div>
    </section>
  );
}
