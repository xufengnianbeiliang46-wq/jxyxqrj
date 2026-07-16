import { spawn, type ChildProcessWithoutNullStreams } from "node:child_process";
import { EventEmitter } from "node:events";
import { existsSync } from "node:fs";
import { dirname } from "node:path";
import { resolveEnginePath } from "./EngineManager";
import { defaultEngineConfig, type EngineRuntimeConfig } from "./engine.config";

export type SpawnPikafishProcess = (
  command: string,
  args: string[],
  options: { cwd: string; windowsHide: boolean }
) => ChildProcessWithoutNullStreams;

export type EngineProcessStatus = "running" | "stopped";
export type EngineLogDirection = "send" | "receive" | "status" | "error";

export interface EngineLogEntry {
  direction: EngineLogDirection;
  message: string;
  timestamp: string;
}

export class PikafishProcessManager {
  private process: ChildProcessWithoutNullStreams | null = null;
  private stdoutBuffer = "";
  private stderrBuffer = "";
  private manualStopRequested = false;
  private restartTimer: NodeJS.Timeout | null = null;
  private readonly outputEmitter = new EventEmitter();

  constructor(
    private readonly config: EngineRuntimeConfig = defaultEngineConfig,
    private readonly spawnProcess: SpawnPikafishProcess = spawn,
    private readonly fileExists: (path: string) => boolean = existsSync,
    private readonly handshakeTimeoutMs = 10000
  ) {}

  async startEngine(): Promise<void> {
    if (this.process) {
      return;
    }

    this.manualStopRequested = false;
    this.clearRestartTimer();
    const enginePath = resolveEnginePath(this.config, { exists: this.fileExists });

    if (!this.fileExists(enginePath)) {
      const error = new Error(`找不到Pikafish引擎：${enginePath}`);
      this.emitError(error);
      throw error;
    }

    let engineProcess: ChildProcessWithoutNullStreams;

    try {
      engineProcess = this.spawnProcess(enginePath, [], {
        cwd: dirname(enginePath),
        windowsHide: true
      });
    } catch (error) {
      const wrappedError = new Error(`Pikafish启动失败：${error instanceof Error ? error.message : String(error)}`);
      this.emitError(wrappedError);
      throw wrappedError;
    }

    this.process = engineProcess;
    engineProcess.stdout.setEncoding("utf8");
    engineProcess.stderr.setEncoding("utf8");
    engineProcess.stdout.on("data", (chunk: string) => this.handleOutputChunk(chunk, "stdout"));
    engineProcess.stderr.on("data", (chunk: string) => this.handleOutputChunk(chunk, "stderr"));
    engineProcess.once("exit", (code, signal) => {
      this.process = null;
      this.emitStatus("stopped");

      const abnormalExit = Boolean(code && code !== 0) || Boolean(signal && signal !== "SIGTERM");

      if (code && code !== 0) {
        this.emitError(new Error(`Pikafish进程异常退出，退出码：${code}`));
      }

      if (signal && signal !== "SIGTERM") {
        this.emitError(new Error(`Pikafish进程被信号终止：${signal}`));
      }

      if (abnormalExit && !this.manualStopRequested) {
        this.scheduleRestart();
      }
    });

    await new Promise<void>((resolveStart, rejectStart) => {
      engineProcess.once("spawn", () => {
        this.emitStatus("running");
        void this.initializeUciSession()
          .then(resolveStart)
          .catch((error) => {
            const wrappedError = error instanceof Error
              ? error
              : new Error("Pikafish UCI初始化失败");
            this.emitError(wrappedError);
            this.stopEngine();
            rejectStart(wrappedError);
          });
      });
      engineProcess.once("error", (error) => {
        this.process = null;
        const wrappedError = new Error(`Pikafish启动失败：${error.message}`);
        this.emitError(wrappedError);
        rejectStart(wrappedError);
      });
    });
  }

  stopEngine(): void {
    if (!this.process) {
      return;
    }

    this.manualStopRequested = true;
    this.clearRestartTimer();
    const engineProcess = this.process;
    this.sendCommand("quit");
    this.process = null;

    if (!engineProcess.kill()) {
      this.emitStatus("stopped");
    }
  }

  sendCommand(command: string): void {
    if (!this.process) {
      const error = new Error("UCI通信错误：Pikafish引擎未运行");
      this.emitError(error);
      throw error;
    }

    this.emitLog("send", command);
    this.process.stdin.write(`${command}\n`);
  }

  async analyzePosition(fen: string, depth = this.config.depth): Promise<void> {
    await this.startEngine();
    this.sendCommand(`position fen ${fen}`);
    this.sendCommand(`go depth ${depth}`);
  }

  onOutput(handler: (line: string) => void): () => void {
    this.outputEmitter.on("output", handler);
    return () => this.outputEmitter.off("output", handler);
  }

  onStatus(handler: (status: EngineProcessStatus) => void): () => void {
    this.outputEmitter.on("status", handler);
    return () => this.outputEmitter.off("status", handler);
  }

  onLog(handler: (entry: EngineLogEntry) => void): () => void {
    this.outputEmitter.on("log", handler);
    return () => this.outputEmitter.off("log", handler);
  }

  onError(handler: (message: string) => void): () => void {
    this.outputEmitter.on("error-message", handler);
    return () => this.outputEmitter.off("error-message", handler);
  }

  isRunning(): boolean {
    return this.process !== null;
  }

  private applyEngineOptions(): void {
    this.sendCommand(`setoption name Threads value ${this.config.threads}`);
    this.sendCommand(`setoption name Hash value ${this.config.hash}`);
    this.sendCommand(`setoption name MultiPV value ${this.config.multiPV}`);
  }

  private async initializeUciSession(): Promise<void> {
    const uciReady = this.waitForOutput(
      (line) => line.trim() === "uciok",
      "等待Pikafish返回 uciok 超时"
    );
    this.sendCommand("uci");
    await uciReady;

    this.applyEngineOptions();

    const engineReady = this.waitForOutput(
      (line) => line.trim() === "readyok",
      "等待Pikafish返回 readyok 超时"
    );
    this.sendCommand("isready");
    await engineReady;
  }

  private waitForOutput(predicate: (line: string) => boolean, timeoutMessage: string): Promise<string> {
    return new Promise((resolveReady, rejectReady) => {
      let unsubscribe: () => void = () => undefined;
      const timeout = setTimeout(() => {
        unsubscribe();
        rejectReady(new Error(timeoutMessage));
      }, this.handshakeTimeoutMs);

      unsubscribe = this.onOutput((line) => {
        if (!predicate(line)) {
          return;
        }

        clearTimeout(timeout);
        unsubscribe();
        resolveReady(line);
      });
    });
  }

  private handleOutputChunk(chunk: string, stream: "stdout" | "stderr"): void {
    const buffer = stream === "stdout" ? this.stdoutBuffer + chunk : this.stderrBuffer + chunk;
    const lines = buffer.split(/\r?\n/);
    const rest = lines.pop() ?? "";

    if (stream === "stdout") {
      this.stdoutBuffer = rest;
    } else {
      this.stderrBuffer = rest;
    }

    lines.filter(Boolean).forEach((line) => {
      this.outputEmitter.emit("output", line);
      this.emitLog(stream === "stdout" ? "receive" : "error", line);
    });
  }

  private emitStatus(status: EngineProcessStatus): void {
    this.outputEmitter.emit("status", status);
    this.emitLog("status", status);
  }

  private emitError(error: Error): void {
    this.outputEmitter.emit("error-message", error.message);
    this.emitLog("error", error.message);
  }

  private emitLog(direction: EngineLogDirection, message: string): void {
    this.outputEmitter.emit("log", {
      direction,
      message,
      timestamp: new Date().toISOString()
    } satisfies EngineLogEntry);
  }

  private scheduleRestart(): void {
    if (this.restartTimer) {
      return;
    }

    this.emitLog("status", "restarting");
    this.restartTimer = setTimeout(() => {
      this.restartTimer = null;
      void this.startEngine().catch((error) => {
        this.emitError(error instanceof Error ? error : new Error("Pikafish自动重启失败"));
      });
    }, 800);
  }

  private clearRestartTimer(): void {
    if (!this.restartTimer) {
      return;
    }

    clearTimeout(this.restartTimer);
    this.restartTimer = null;
  }
}
