export interface EngineConfig {
  path: string;
  depth: number;
  threads: number;
  hash: number;
}

export const defaultEngineConfig: EngineConfig = {
  path: "./engines/pikafish.exe",
  depth: 18,
  threads: 4,
  hash: 512
};
