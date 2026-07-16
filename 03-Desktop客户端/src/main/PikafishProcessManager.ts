import { spawn, type ChildProcessWithoutNullStreams } from "node:child_process";
import { EventEmitter } from "node:events";
import { dirname, resolve } from "node:path";
import { defaultEngineConfig, type EngineRuntimeConfig } from "./engine.config";

export type SpawnPikafishProcess = (
  command: string,
  args: string[],
  options: { cwd: string; windowsHide: boolean }
) => ChildProcessWithoutNullStreams;

export class PikafishProcessManager {
  private process: ChildProcessWithoutNullStreams | null = null;
  private stdoutBuffer = "";
  private stderrBuffer = "";
  private readonly outputEmitter = new EventEmitter();

  constructor(
    private readonly config: EngineRuntimeConfig = defaultEngineConfig,
    private readonly spawnProcess: SpawnPikafishProcess = spawn
  ) {}

  async startEngine(): Promise<void> {
    if (this.process) {
      return;
    }

    const enginePath = resolve(this.config.path);
    const engineProcess = this.spawnProcess(enginePath, [], {
      cwd: dirname(enginePath),
      windowsHide: true
    });
    this.process = engineProcess;
    engineProcess.stdout.setEncoding("utf8");
    engineProcess.stderr.setEncoding("utf8");
    engineProcess.stdout.on("data", (chunk: string) => this.handleOutputChunk(chunk, "stdout"));
    engineProcess.stderr.on("data", (chunk: string) => this.handleOutputChunk(chunk, "stderr"));
    engineProcess.once("exit", () => {
      this.process = null;
      this.outputEmitter.emit("status", "stopped");
    });

    await new Promise<void>((resolveStart, rejectStart) => {
      engineProcess.once("spawn", () => {
        this.outputEmitter.emit("status", "running");
        this.applyEngineOptions();
        resolveStart();
      });
      engineProcess.once("error", (error) => {
        this.process = null;
        rejectStart(error);
      });
    });
  }

  stopEngine(): void {
    if (!this.process) {
      return;
    }

    this.sendCommand("quit");
    this.process.kill();
    this.process = null;
    this.outputEmitter.emit("status", "stopped");
  }

  sendCommand(command: string): void {
    if (!this.process) {
      throw new Error("Pikafish engine is not running");
    }

    this.process.stdin.write(`${command}\n`);
  }

  onOutput(handler: (line: string) => void): () => void {
    this.outputEmitter.on("output", handler);
    return () => this.outputEmitter.off("output", handler);
  }

  onStatus(handler: (status: "running" | "stopped") => void): () => void {
    this.outputEmitter.on("status", handler);
    return () => this.outputEmitter.off("status", handler);
  }

  isRunning(): boolean {
    return this.process !== null;
  }

  private applyEngineOptions(): void {
    this.sendCommand(`setoption name Threads value ${this.config.threads}`);
    this.sendCommand(`setoption name Hash value ${this.config.hash}`);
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

    lines.filter(Boolean).forEach((line) => this.outputEmitter.emit("output", line));
  }
}
