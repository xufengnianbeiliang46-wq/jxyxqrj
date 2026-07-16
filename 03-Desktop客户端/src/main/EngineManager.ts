import { existsSync } from "node:fs";
import { basename, dirname, isAbsolute, resolve } from "node:path";
import { defaultEngineConfig, type EngineRuntimeConfig } from "./engine.config";

export interface EngineStatus {
  installed: boolean;
  path: string;
  version: string;
  running: boolean;
}

export interface EngineManagerProcessLike {
  isRunning(): boolean;
  sendCommand(command: string): void;
  onOutput(handler: (line: string) => void): () => void;
}

export interface EngineManagerOptions {
  config?: EngineRuntimeConfig;
  processManager?: EngineManagerProcessLike;
  cwd?: string;
  resourcesPath?: string;
  executablePath?: string;
  exists?: (path: string) => boolean;
}

export class EngineManager {
  private version = "unknown";
  private cleanupOutput: (() => void) | null = null;
  private readonly config: EngineRuntimeConfig;
  private readonly processManager?: EngineManagerProcessLike;
  private readonly cwd: string;
  private readonly resourcesPath?: string;
  private readonly executablePath: string;
  private readonly exists: (path: string) => boolean;

  constructor(options: EngineManagerOptions = {}) {
    this.config = options.config ?? defaultEngineConfig;
    this.processManager = options.processManager;
    this.cwd = options.cwd ?? process.cwd();
    this.resourcesPath = options.resourcesPath ?? getElectronResourcesPath();
    this.executablePath = options.executablePath ?? process.execPath;
    this.exists = options.exists ?? existsSync;

    if (this.processManager) {
      this.cleanupOutput = this.processManager.onOutput((line) => this.recordEngineOutput(line));
    }
  }

  dispose(): void {
    this.cleanupOutput?.();
    this.cleanupOutput = null;
  }

  getStatus(): EngineStatus {
    const enginePath = this.findEnginePath();

    return {
      installed: this.exists(enginePath),
      path: enginePath,
      version: this.version,
      running: this.processManager?.isRunning() ?? false
    };
  }

  findEnginePath(): string {
    return resolveEnginePath(this.config, {
      cwd: this.cwd,
      resourcesPath: this.resourcesPath,
      executablePath: this.executablePath,
      exists: this.exists
    });
  }

  validateEngineInstalled(): boolean {
    return this.getStatus().installed;
  }

  getEngineVersion(): string {
    return this.version;
  }

  requestVersion(): void {
    if (!this.processManager?.isRunning()) {
      throw new Error("Pikafish引擎未运行，无法获取版本");
    }

    this.processManager.sendCommand("uci");
  }

  recordEngineOutput(line: string): void {
    const nameMatch = /^id\s+name\s+(.+)$/i.exec(line.trim());

    if (nameMatch) {
      this.version = nameMatch[1];
    }
  }
}

export interface ResolveEnginePathOptions {
  cwd?: string;
  resourcesPath?: string;
  executablePath?: string;
  exists?: (path: string) => boolean;
}

export function resolveEnginePath(
  config: EngineRuntimeConfig = defaultEngineConfig,
  options: ResolveEnginePathOptions = {}
): string {
  const exists = options.exists ?? existsSync;
  const candidates = resolveEngineCandidates(config, options);
  return candidates.find((candidate) => exists(candidate)) ?? candidates[0];
}

export function resolveEngineCandidates(
  config: EngineRuntimeConfig = defaultEngineConfig,
  options: ResolveEnginePathOptions = {}
): string[] {
  const cwd = options.cwd ?? process.cwd();
  const resourcesPath = options.resourcesPath ?? getElectronResourcesPath();
  const executablePath = options.executablePath ?? process.execPath;
  const engineFileName = basename(config.path || "pikafish.exe");
  const candidates = [
    resourcesPath ? resolve(resourcesPath, "engines", engineFileName) : null,
    isAbsolute(config.path) ? config.path : resolve(cwd, config.path),
    resolve(cwd, "engines", engineFileName),
    resolve(dirname(executablePath), "engines", engineFileName)
  ].filter((candidate): candidate is string => Boolean(candidate));

  return Array.from(new Set(candidates));
}

function getElectronResourcesPath(): string | undefined {
  return (process as NodeJS.Process & { resourcesPath?: string }).resourcesPath;
}
