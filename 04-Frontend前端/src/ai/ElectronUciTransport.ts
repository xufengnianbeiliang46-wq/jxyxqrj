import { MockUciTransport } from "./MockUciTransport";
import type { UciTransport } from "./PikafishEngine";

export type EngineProcessStatus = "missing-bridge" | "idle" | "starting" | "running" | "stopped";

export interface AiEngineBridge {
  start(): Promise<unknown>;
  stop(): Promise<unknown>;
  sendCommand(command: string): Promise<unknown>;
  onOutput(handler: (line: string) => void): () => void;
  onStatus?(handler: (status: "running" | "stopped") => void): () => void;
}

declare global {
  interface Window {
    aiEngine?: AiEngineBridge;
  }
}

export class ElectronUciTransport implements UciTransport {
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

  private emit(line: string): void {
    this.handlers.forEach((handler) => handler(line));
  }
}

export function createRendererUciTransport(): UciTransport {
  if (typeof window !== "undefined" && window.aiEngine) {
    return new ElectronUciTransport(window.aiEngine);
  }

  return new MockUciTransport();
}
