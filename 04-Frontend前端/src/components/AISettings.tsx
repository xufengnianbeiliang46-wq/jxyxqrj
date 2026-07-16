import { applyEngineDifficultyPreset, defaultEngineConfig, engineDifficultyPresets, type EngineConfig } from "../ai/engine.config";

const storageKey = "jxy.ai.settings.v1";

export type AISettingsValue = EngineConfig;

interface AISettingsProps {
  settings: AISettingsValue;
  onChange: (settings: AISettingsValue) => void;
}

export function AISettings({ settings, onChange }: AISettingsProps) {
  function updateSetting(field: keyof Pick<AISettingsValue, "depth" | "moveTimeMs" | "threads" | "hash" | "multiPV">, value: number) {
    const nextSettings = normalizeAISettings({
      ...settings,
      [field]: value
    });
    saveAISettings(nextSettings);
    onChange(nextSettings);
  }

  function applyPreset(depth: number) {
    const preset = engineDifficultyPresets.find((item) => item.depth === depth);

    if (!preset) {
      return;
    }

    const nextSettings = normalizeAISettings(applyEngineDifficultyPreset(settings, preset));
    saveAISettings(nextSettings);
    onChange(nextSettings);
  }

  return (
    <section className="ai-settings-page">
      <div className="settings-toolbar panel">
        <div>
          <span className="eyebrow">AI参数控制</span>
          <h2>Pikafish 分析设置</h2>
          <p>参数会保存到本机 localStorage，并在下一次分析前发送给引擎。</p>
        </div>
        <button type="button" onClick={() => onChange(resetAISettings())}>
          恢复默认
        </button>
      </div>

      <div className="difficulty-presets settings-presets" aria-label="AI难度预设">
        {engineDifficultyPresets.map((preset) => (
          <button
            type="button"
            key={preset.key}
            className={settings.depth === preset.depth ? "active" : ""}
            onClick={() => applyPreset(preset.depth)}
          >
            {preset.label}
            <small>D{preset.depth}</small>
          </button>
        ))}
      </div>

      <div className="settings-grid">
        <SettingControl
          label="搜索深度"
          value={settings.depth}
          min={1}
          max={40}
          unit="Depth"
          onChange={(value) => updateSetting("depth", value)}
        />
        <SettingControl
          label="思考时间"
          value={settings.moveTimeMs}
          min={300}
          max={10000}
          step={100}
          unit="ms"
          onChange={(value) => updateSetting("moveTimeMs", value)}
        />
        <SettingControl
          label="CPU线程"
          value={settings.threads}
          min={1}
          max={32}
          unit="Threads"
          onChange={(value) => updateSetting("threads", value)}
        />
        <SettingControl
          label="Hash大小"
          value={settings.hash}
          min={64}
          max={4096}
          step={64}
          unit="MB"
          onChange={(value) => updateSetting("hash", value)}
        />
        <SettingControl
          label="MultiPV"
          value={settings.multiPV}
          min={1}
          max={8}
          unit="Lines"
          onChange={(value) => updateSetting("multiPV", value)}
        />
      </div>
    </section>
  );
}

interface SettingControlProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit: string;
  onChange: (value: number) => void;
}

function SettingControl({ label, value, min, max, step = 1, unit, onChange }: SettingControlProps) {
  return (
    <section className="panel setting-control">
      <div className="setting-control-header">
        <span>{label}</span>
        <strong>
          {value} {unit}
        </strong>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      />
      <input
        type="number"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </section>
  );
}

export function loadAISettings(storage: StorageLike = getStorage()): AISettingsValue {
  const rawSettings = storage.getItem(storageKey);

  if (!rawSettings) {
    return defaultAISettings();
  }

  try {
    return normalizeAISettings({
      ...defaultAISettings(),
      ...(JSON.parse(rawSettings) as Partial<AISettingsValue>)
    });
  } catch {
    return defaultAISettings();
  }
}

export function saveAISettings(settings: AISettingsValue, storage: StorageLike = getStorage()): AISettingsValue {
  const normalizedSettings = normalizeAISettings(settings);
  storage.setItem(storageKey, JSON.stringify(normalizedSettings));
  return normalizedSettings;
}

export function resetAISettings(storage: StorageLike = getStorage()): AISettingsValue {
  const defaults = defaultAISettings();
  storage.setItem(storageKey, JSON.stringify(defaults));
  return defaults;
}

export function defaultAISettings(): AISettingsValue {
  return {
    ...defaultEngineConfig,
    depth: 18,
    moveTimeMs: 2500,
    threads: 4,
    hash: 512,
    multiPV: 3
  };
}

export function normalizeAISettings(settings: AISettingsValue): AISettingsValue {
  return {
    ...settings,
    depth: clampInteger(settings.depth, 1, 40),
    moveTimeMs: clampInteger(settings.moveTimeMs, 300, 10000),
    threads: clampInteger(settings.threads, 1, 32),
    hash: clampInteger(settings.hash, 64, 4096),
    multiPV: clampInteger(settings.multiPV, 1, 8)
  };
}

interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

function getStorage(): StorageLike {
  if (typeof localStorage !== "undefined") {
    return localStorage;
  }

  return new MemorySettingsStorage();
}

function clampInteger(value: number, min: number, max: number): number {
  const normalized = Number.isFinite(value) ? Math.round(value) : min;
  return Math.min(max, Math.max(min, normalized));
}

class MemorySettingsStorage implements StorageLike {
  private readonly values = new Map<string, string>();

  getItem(key: string): string | null {
    return this.values.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.values.set(key, value);
  }
}
