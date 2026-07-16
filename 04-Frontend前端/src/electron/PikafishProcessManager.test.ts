import { EventEmitter } from "node:events";
import { describe, expect, it } from "vitest";
import { PikafishProcessManager } from "../../../03-Desktop客户端/src/main/PikafishProcessManager";
import type { EngineRuntimeConfig } from "../../../03-Desktop客户端/src/main/engine.config";

describe("PikafishProcessManager", () => {
  it("starts pikafish.exe, applies engine options, forwards output, and stops", async () => {
    const fakeProcess = new FakeChildProcess();
    const config: EngineRuntimeConfig = {
      path: "./engines/pikafish.exe",
      depth: 18,
      threads: 4,
      hash: 512,
      multiPV: 3
    };
    const manager = new PikafishProcessManager(config, (command, args, options) => {
      fakeProcess.spawnArgs = { command, args, options };
      queueMicrotask(() => fakeProcess.emit("spawn"));
      return fakeProcess as never;
    }, () => true);
    const outputLines: string[] = [];
    const logs: string[] = [];

    manager.onOutput((line) => outputLines.push(line));
    manager.onLog((entry) => logs.push(`${entry.direction}:${entry.message}`));
    await manager.startEngine();
    await manager.analyzePosition("startpos", 10);
    manager.stopEngine();

    expect(fakeProcess.spawnArgs?.command.endsWith("pikafish.exe")).toBe(true);
    expect(fakeProcess.spawnArgs?.options.windowsHide).toBe(true);
    expect(fakeProcess.stdin.writes).toEqual([
      "uci\n",
      "setoption name Threads value 4\n",
      "setoption name Hash value 512\n",
      "setoption name MultiPV value 3\n",
      "isready\n",
      "position fen startpos\n",
      "go depth 10\n",
      "quit\n"
    ]);
    expect(outputLines).toEqual(["uciok", "readyok"]);
    expect(logs).toEqual([
      "status:running",
      "send:uci",
      "receive:uciok",
      "send:setoption name Threads value 4",
      "send:setoption name Hash value 512",
      "send:setoption name MultiPV value 3",
      "send:isready",
      "receive:readyok",
      "send:position fen startpos",
      "send:go depth 10",
      "send:quit",
      "status:stopped"
    ]);
    expect(fakeProcess.killed).toBe(true);
  });

  it("reports a missing engine before spawning", async () => {
    const config: EngineRuntimeConfig = {
      path: "./engines/pikafish.exe",
      depth: 18,
      threads: 4,
      hash: 512,
      multiPV: 3
    };
    const manager = new PikafishProcessManager(config, () => {
      throw new Error("spawn should not run");
    }, () => false);
    const errors: string[] = [];

    manager.onError((message) => errors.push(message));

    await expect(manager.startEngine()).rejects.toThrow("找不到Pikafish引擎");
    expect(errors[0]).toContain("找不到Pikafish引擎");
  });
});

class FakeChildProcess extends EventEmitter {
  readonly stdout = new FakeStream();
  readonly stderr = new FakeStream();
  readonly stdin = {
    writes: [] as string[],
    write: (command: string) => {
      this.stdin.writes.push(command);
      if (command === "uci\n") {
        queueMicrotask(() => this.stdout.emit("data", "uciok\n"));
      }
      if (command === "isready\n") {
        queueMicrotask(() => this.stdout.emit("data", "readyok\n"));
      }
    }
  };
  killed = false;
  spawnArgs: { command: string; args: string[]; options: { cwd: string; windowsHide: boolean } } | null = null;

  kill(): boolean {
    this.killed = true;
    this.emit("exit", 0);
    return true;
  }
}

class FakeStream extends EventEmitter {
  setEncoding(_encoding: BufferEncoding): void {
    return undefined;
  }
}
