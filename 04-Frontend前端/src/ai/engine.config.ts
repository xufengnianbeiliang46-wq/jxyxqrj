export interface EngineConfig {
  path: string;
  depth: number;
  moveTimeMs: number;
  threads: number;
  hash: number;
  multiPV: number;
}

export const defaultEngineConfig: EngineConfig = {
  path: "./engines/pikafish.exe",
  depth: 18,
  moveTimeMs: 2500,
  threads: 4,
  hash: 512,
  multiPV: 3
};

export interface EngineDifficultyPreset {
  key: "beginner" | "normal" | "expert" | "master";
  label: string;
  depth: number;
}

export const engineDifficultyPresets: EngineDifficultyPreset[] = [
  { key: "beginner", label: "初级", depth: 8 },
  { key: "normal", label: "普通", depth: 12 },
  { key: "expert", label: "高手", depth: 16 },
  { key: "master", label: "大师", depth: 20 }
];

export function applyEngineDifficultyPreset(config: EngineConfig, preset: EngineDifficultyPreset): EngineConfig {
  return {
    ...config,
    depth: preset.depth
  };
}
