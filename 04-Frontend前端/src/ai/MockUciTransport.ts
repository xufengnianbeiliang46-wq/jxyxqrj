import type { EngineLogEntry, EngineRuntimeControls, EngineRuntimeStatus } from "./EngineRuntime";
import type { UciTransport } from "./PikafishEngine";

export class MockUciTransport implements UciTransport, EngineRuntimeControls {
  private readonly handlers = new Set<(line: string) => void>();
  private readonly logHandlers = new Set<(entry: EngineLogEntry) => void>();
  private running = false;
  private multiPV = 1;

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

    if (command.startsWith("setoption name MultiPV value")) {
      const parts = command.split(/\s+/);
      const value = Number.parseInt(parts[parts.length - 1] ?? "1", 10);
      this.multiPV = Number.isFinite(value) ? Math.max(1, value) : 1;
      return;
    }

    if (command.startsWith("setoption name")) {
      return;
    }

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
      const lines = [
        "info depth 18 multipv 1 score cp 35 nodes 120000 nps 600000 pv h2e2 h9g7",
        "info depth 18 multipv 2 score cp 18 nodes 118000 nps 590000 pv b0c2 b9c7",
        "info depth 18 multipv 3 score mate 6 nodes 112000 nps 560000 pv h0g2 h9g7"
      ];
      lines.slice(0, this.multiPV).forEach((line) => this.emitAsync(line));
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
      running: this.running,
      available: true,
      fileValid: true,
      installRequired: false,
      message: "Mock Pikafish已就绪"
    };
  }

  async installEngine(): Promise<EngineRuntimeStatus> {
    return {
      installed: true,
      path: "mock://pikafish.exe",
      version: "Mock Pikafish 1.0",
      running: this.running,
      available: true,
      fileValid: true,
      installRequired: false,
      message: "Mock环境已模拟安装AI引擎"
    };
  }

  async updateEngine(): Promise<EngineRuntimeStatus> {
    return {
      installed: true,
      path: "mock://pikafish.exe",
      version: "Mock Pikafish 1.0",
      running: this.running,
      available: true,
      fileValid: true,
      installRequired: false,
      message: "Mock环境已模拟更新AI引擎"
    };
  }

  async verifyEngine(): Promise<EngineRuntimeStatus> {
    return {
      installed: true,
      path: "mock://pikafish.exe",
      version: "Mock Pikafish 1.0",
      running: this.running,
      available: true,
      fileValid: true,
      installRequired: false,
      ok: true,
      uciOk: true,
      readyOk: true,
      message: "Mock Pikafish UCI通信验证通过"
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
