export interface EngineRuntimeConfig {
  path: string;
  depth: number;
  threads: number;
  hash: number;
  multiPV: number;
}

export const defaultEngineConfig: EngineRuntimeConfig = {
  path: "./engines/pikafish.exe",
  depth: 18,
  threads: 4,
  hash: 512,
  multiPV: 3
};
