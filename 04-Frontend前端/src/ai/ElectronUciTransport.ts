import { MockUciTransport } from "./MockUciTransport";
import type { EngineLogEntry, EngineRuntimeControls, EngineRuntimeStatus } from "./EngineRuntime";
import type { UciTransport } from "./PikafishEngine";

export type EngineProcessStatus = "missing-bridge" | "idle" | "starting" | "running" | "stopped";

export interface AiEngineBridge {
  start(): Promise<unknown>;
  stop(): Promise<unknown>;
  sendCommand(command: string): Promise<unknown>;
  queryStatus?(): Promise<EngineRuntimeStatus>;
  installEngine?(sourcePath?: string): Promise<EngineRuntimeStatus>;
  updateEngine?(sourcePath?: string): Promise<EngineRuntimeStatus>;
  verifyEngine?(): Promise<EngineRuntimeStatus>;
  onOutput(handler: (line: string) => void): () => void;
  onStatus?(handler: (status: "running" | "stopped") => void): () => void;
  onLog?(handler: (entry: EngineLogEntry) => void): () => void;
  onError?(handler: (message: string) => void): () => void;
}

declare global {
  interface Window {
    aiEngine?: AiEngineBridge;
  }
}

export class ElectronUciTransport implements UciTransport, EngineRuntimeControls {
  private readonly handlers = new Set<(line: string) => void>();
  private cleanupOutput: (() => void) | null = null;
  private cleanupStatus: (() => void) | null = null;
  private status: EngineProcessStatus = "idle";

  constructor(private readonly bridge: AiEngineBridge) {}

  async start(): Promise<void> {
    if (!this.cleanupOutput) {
      this.cleanupOutput = this.bridge.onOutput((line) => this.emit(line));
    }

    if (!this.cleanupStatus && this.bridge.onStatus) {
      this.cleanupStatus = this.bridge.onStatus((status) => {
        this.status = status;
      });
    }

    this.status = "starting";
    await this.bridge.start();
    this.status = "running";
  }

  async stop(): Promise<void> {
    await this.bridge.stop();
    this.status = "stopped";
    this.cleanupOutput?.();
    this.cleanupStatus?.();
    this.cleanupOutput = null;
    this.cleanupStatus = null;
  }

  async send(command: string): Promise<void> {
    await this.bridge.sendCommand(command);
  }

  onLine(handler: (line: string) => void): () => void {
    this.handlers.add(handler);
    return () => this.handlers.delete(handler);
  }

  getStatus(): EngineProcessStatus {
    return this.status;
  }

  async queryStatus(): Promise<EngineRuntimeStatus> {
    return this.bridge.queryStatus?.() ?? {
      installed: false,
      path: "",
      version: "unknown",
      running: this.status === "running"
    };
  }

  async installEngine(sourcePath?: string): Promise<EngineRuntimeStatus> {
    if (!this.bridge.installEngine) {
      throw new Error("当前运行环境不支持安装AI引擎");
    }

    return this.bridge.installEngine(sourcePath);
  }

  async updateEngine(sourcePath?: string): Promise<EngineRuntimeStatus> {
    if (!this.bridge.updateEngine) {
      throw new Error("当前运行环境不支持更新AI引擎");
    }

    return this.bridge.updateEngine(sourcePath);
  }

  async verifyEngine(): Promise<EngineRuntimeStatus> {
    if (!this.bridge.verifyEngine) {
      throw new Error("当前运行环境不支持验证AI引擎");
    }

    return this.bridge.verifyEngine();
  }

  onLog(handler: (entry: EngineLogEntry) => void): () => void {
    if (!this.bridge.onLog) {
      return () => undefined;
    }

    return this.bridge.onLog(handler);
  }

  onError(handler: (message: string) => void): () => void {
    if (!this.bridge.onError) {
      return () => undefined;
    }

    return this.bridge.onError(handler);
  }

  private emit(line: string): void {
    this.handlers.forEach((handler) => handler(line));
  }
}

export function createRendererUciTransport(): UciTransport & EngineRuntimeControls {
  if (typeof window !== "undefined" && window.aiEngine) {
    return new ElectronUciTransport(window.aiEngine);
  }

  return new MockUciTransport();
}
