import type { EngineLogEntry, EngineRuntimeControls, EngineRuntimeStatus } from "./EngineRuntime";
import type { UciTransport } from "./PikafishEngine";

export class MockUciTransport implements UciTransport, EngineRuntimeControls {
  private readonly handlers = new Set<(line: string) => void>();
  private readonly logHandlers = new Set<(entry: EngineLogEntry) => void>();
  private running = false;

  async start(): Promise<void> {
    this.running = true;
    this.emitLog("status", "running");
  }

  async stop(): Promise<void> {
    this.running = false;
    this.emitLog("status", "stopped");
  }

  send(command: string): void {
    if (!this.running) {
      throw new Error("Mock UCI transport is not running");
    }

    this.emitLog("send", command);

    if (command === "uci") {
      this.emitAsync("id name Mock Pikafish 1.0");
      this.emitAsync("uciok");
      return;
    }

    if (command === "isready") {
      this.emitAsync("readyok");
      return;
    }

    if (command.startsWith("go depth")) {
      this.emitAsync("info depth 18 score cp 35 pv h2e2 h9g7");
      this.emitAsync("bestmove h2e2 ponder h9g7");
    }
  }

  onLine(handler: (line: string) => void): () => void {
    this.handlers.add(handler);
    return () => this.handlers.delete(handler);
  }

  async queryStatus(): Promise<EngineRuntimeStatus> {
    return {
      installed: true,
      path: "mock://pikafish.exe",
      version: "Mock Pikafish 1.0",
      running: this.running
    };
  }

  onLog(handler: (entry: EngineLogEntry) => void): () => void {
    this.logHandlers.add(handler);
    return () => this.logHandlers.delete(handler);
  }

  private emitAsync(line: string): void {
    queueMicrotask(() => {
      this.handlers.forEach((handler) => handler(line));
      this.emitLog("receive", line);
    });
  }

  private emitLog(direction: EngineLogEntry["direction"], message: string): void {
    const entry: EngineLogEntry = {
      direction,
      message,
      timestamp: new Date().toISOString()
    };

    this.logHandlers.forEach((handler) => handler(entry));
  }
}
