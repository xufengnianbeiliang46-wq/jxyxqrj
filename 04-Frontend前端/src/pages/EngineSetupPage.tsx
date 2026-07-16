import type { EngineRuntimeStatus } from "../ai/EngineRuntime";

interface EngineSetupPageProps {
  runtimeStatus: EngineRuntimeStatus;
  verificationStatus: EngineRuntimeStatus | null;
  onInstall: () => void;
  onUpdate: () => void;
  onVerify: () => void;
  onTestRun: () => void;
  onRefresh: () => void;
}

export function EngineSetupPage({
  runtimeStatus,
  verificationStatus,
  onInstall,
  onUpdate,
  onVerify,
  onTestRun,
  onRefresh
}: EngineSetupPageProps) {
  const effectiveStatus = verificationStatus ?? runtimeStatus;
  const available = Boolean(effectiveStatus.available ?? effectiveStatus.ok ?? runtimeStatus.running);
  const fileValidity = formatFileValidity(effectiveStatus.fileValid, runtimeStatus.installed);

  return (
    <section className="engine-setup-page">
      <div className="panel engine-setup-toolbar">
        <div>
          <span className="eyebrow">AI引擎设置</span>
          <h2>{available ? "Pikafish可用" : runtimeStatus.installed ? "Pikafish待验证" : "AI引擎未安装"}</h2>
          <p>首次运行需要放置 `engines/pikafish.exe`，验证通过后即可执行真实局面分析。</p>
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
          <button type="button" onClick={onTestRun} disabled={!runtimeStatus.installed}>
            测试运行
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
            <span>当前路径</span>
            <code title={runtimeStatus.path}>{runtimeStatus.path || "engines/pikafish.exe"}</code>
            <span>版本</span>
            <strong>{effectiveStatus.version || "unknown"}</strong>
            <span>文件有效性</span>
            <strong>{fileValidity}</strong>
            <span>是否可用</span>
            <strong>{available ? "可用" : "不可用"}</strong>
            <span>运行</span>
            <strong>{runtimeStatus.running ? "运行中" : "未运行"}</strong>
            <span>提示</span>
            <strong>{effectiveStatus.message ?? (runtimeStatus.installed ? "建议验证UCI" : "请选择 pikafish.exe")}</strong>
            <span>错误</span>
            <code title={effectiveStatus.error}>{effectiveStatus.error || "无"}</code>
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
          <span className="eyebrow">首次运行引导</span>
          <code className="fen-block">engines/pikafish.exe</code>
          <div className="setup-steps">
            <span>1. 放置或选择 Pikafish Windows exe</span>
            <span>2. 验证 UCI 握手并读取版本</span>
            <span>3. 测试 FEN 深度 10 并等待 bestmove</span>
          </div>
          <p>开发环境检测项目根目录的 engines；安装包检测 resources/engines/pikafish.exe。</p>
        </section>
      </div>
    </section>
  );
}

function formatFileValidity(fileValid: boolean | undefined, installed: boolean): string {
  if (!installed) {
    return "未安装";
  }

  if (fileValid === true) {
    return "有效";
  }

  if (fileValid === false) {
    return "无效";
  }

  return "待验证";
}
