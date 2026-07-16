import { applyEngineDifficultyPreset, engineDifficultyPresets, type EngineConfig } from "../ai/engine.config";
import type { EngineAnalysisResult } from "../ai/EngineAdapter";
import type { Color } from "../engine/XiangQiEngineAdapter";

export type AIPlayStatus = "idle" | "thinking" | "paused" | "error";

interface AIPlayPanelProps {
  enabled: boolean;
  status: AIPlayStatus;
  currentPlayer: Color;
  playerSide: Color;
  aiSide: Color;
  config: EngineConfig;
  latestAnalysis: EngineAnalysisResult | null;
  onToggle: () => void;
  onNewGame: () => void;
  onRestartGame: () => void;
  onSaveGame: () => void;
  onLoadGame: () => void;
  onUndo: () => void;
  onPause: () => void;
  onResume: () => void;
  onStopAi: () => void;
  canLoadGame: boolean;
  onConfigChange: (config: EngineConfig) => void;
}

export function AIPlayPanel({
  enabled,
  status,
  currentPlayer,
  playerSide,
  aiSide,
  config,
  latestAnalysis,
  onToggle,
  onNewGame,
  onRestartGame,
  onSaveGame,
  onLoadGame,
  onUndo,
  onPause,
  onResume,
  onStopAi,
  canLoadGame,
  onConfigChange
}: AIPlayPanelProps) {
  const thinking = enabled && status === "thinking";
  const paused = enabled && status === "paused";
  const aiToMove = enabled && currentPlayer === aiSide;
  const statusText = getStatusText(enabled, status, aiToMove);
  const activePreset = engineDifficultyPresets.find((preset) => preset.depth === config.depth)?.key ?? null;

  return (
    <section className="panel ai-play-panel">
      <div className="panel-header">
        <div>
          <span className="eyebrow">AI对弈模式</span>
          <h3>{enabled ? "玩家执红 · Pikafish执黑" : "未开启"}</h3>
        </div>
        <span className={`engine-runtime-badge ${thinking ? "running" : "stopped"}`}>
          {thinking ? "AI思考中" : paused ? "已暂停" : enabled ? "对弈中" : "关闭"}
        </span>
      </div>

      <div className={`ai-thinking-status ${thinking ? "active" : ""}`}>
        <span className="ai-thinking-spinner" aria-hidden="true" />
        <div>
          <strong>{statusText}</strong>
          <p>{thinking ? "正在等待 Pikafish 返回最佳着法，完成后会自动落子。" : "开启后玩家执红先行，黑方由 Pikafish 接管。"}</p>
        </div>
      </div>

      <div className="position-facts">
        <span>玩家</span>
        <strong>{sideText(playerSide)}</strong>
        <span>AI</span>
        <strong>{sideText(aiSide)}</strong>
        <span>当前行棋</span>
        <strong>{sideText(currentPlayer)}</strong>
        <span>轮到AI</span>
        <strong>{aiToMove ? "是" : "否"}</strong>
      </div>

      <div className="ai-play-actions">
        <button type="button" onClick={onToggle}>
          {enabled ? "关闭对弈" : "开启对弈"}
        </button>
        <button type="button" onClick={onNewGame}>
          开始新局
        </button>
        <button type="button" onClick={onRestartGame}>
          重新开始
        </button>
        <button type="button" onClick={onSaveGame}>
          保存棋局
        </button>
        <button type="button" onClick={onLoadGame} disabled={!canLoadGame}>
          加载棋局
        </button>
        <button type="button" onClick={onUndo}>
          悔棋
        </button>
        <button type="button" onClick={onStopAi} disabled={!enabled || !thinking}>
          停止AI
        </button>
        {paused ? (
          <button type="button" onClick={onResume}>
            继续AI
          </button>
        ) : (
          <button type="button" onClick={onPause} disabled={!enabled}>
            暂停AI
          </button>
        )}
      </div>

      <div className="difficulty-presets" aria-label="AI难度预设">
        {engineDifficultyPresets.map((preset) => (
          <button
            type="button"
            key={preset.key}
            className={activePreset === preset.key ? "active" : ""}
            onClick={() => onConfigChange(applyEngineDifficultyPreset(config, preset))}
          >
            {preset.label}
            <small>D{preset.depth}</small>
          </button>
        ))}
      </div>

      <div className="ai-play-difficulty">
        <CompactSetting
          label="Depth"
          value={config.depth}
          min={1}
          max={30}
          onChange={(depth) => onConfigChange({ ...config, depth })}
        />
        <CompactSetting
          label="思考时间"
          value={config.moveTimeMs}
          min={300}
          max={10000}
          step={100}
          unit="ms"
          onChange={(moveTimeMs) => onConfigChange({ ...config, moveTimeMs })}
        />
        <CompactSetting
          label="Threads"
          value={config.threads}
          min={1}
          max={32}
          onChange={(threads) => onConfigChange({ ...config, threads })}
        />
        <CompactSetting
          label="Hash"
          value={config.hash}
          min={64}
          max={4096}
          step={64}
          unit="MB"
          onChange={(hash) => onConfigChange({ ...config, hash })}
        />
      </div>

      <div className="ai-thinking-box">
        <span className="eyebrow">AI思考</span>
        <div className="position-facts">
          <span>当前深度</span>
          <strong>{latestAnalysis?.depth ? `Depth ${latestAnalysis.depth}` : thinking ? "等待深度" : "暂无"}</strong>
          <span>分数</span>
          <strong>{latestAnalysis?.evaluation ?? (thinking ? "计算中" : "暂无")}</strong>
          <span>NPS</span>
          <strong>{latestAnalysis?.nps ? `${formatLargeNumber(latestAnalysis.nps)}/s` : thinking ? "等待NPS" : "暂无"}</strong>
          <span>Hash使用</span>
          <strong>{latestAnalysis?.hashfull ? formatHashUsage(latestAnalysis.hashfull) : "暂无"}</strong>
          <span>思考时间</span>
          <strong>{latestAnalysis ? `${(latestAnalysis.thinkingTimeMs / 1000).toFixed(2)}s` : thinking ? "计时中" : "暂无"}</strong>
          <span>PV主变化</span>
          <code title={latestAnalysis?.principalVariation.join(" ")}>
            {latestAnalysis?.principalVariation.length ? latestAnalysis.principalVariation.join(" ") : "暂无"}
          </code>
        </div>
      </div>
    </section>
  );
}

function getStatusText(enabled: boolean, status: AIPlayStatus, aiToMove: boolean): string {
  if (!enabled) {
    return "AI对弈未开启";
  }

  if (status === "thinking") {
    return "Pikafish正在思考";
  }

  if (status === "paused") {
    return "AI已暂停";
  }

  if (status === "error") {
    return "AI对弈异常";
  }

  return aiToMove ? "等待AI落子" : "等待玩家行棋";
}

interface CompactSettingProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (value: number) => void;
}

function CompactSetting({ label, value, min, max, step = 1, unit = "", onChange }: CompactSettingProps) {
  return (
    <label className="compact-setting">
      <span>{label}</span>
      <input
        type="number"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(clamp(Number(event.target.value), min, max))}
      />
      {unit ? <small>{unit}</small> : null}
    </label>
  );
}

function sideText(side: Color): string {
  return side === "red" ? "红方" : "黑方";
}

function formatLargeNumber(value: number): string {
  return new Intl.NumberFormat("zh-CN", { maximumFractionDigits: 0 }).format(value);
}

function formatHashUsage(hashfull: number): string {
  return `${(hashfull / 10).toFixed(1)}%`;
}

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) {
    return min;
  }

  return Math.min(max, Math.max(min, Math.round(value)));
}
