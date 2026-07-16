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
      hash: 512
    };
    const manager = new PikafishProcessManager(config, (command, args, options) => {
      fakeProcess.spawnArgs = { command, args, options };
      queueMicrotask(() => fakeProcess.emit("spawn"));
      return fakeProcess as never;
    });
    const outputLines: string[] = [];

    manager.onOutput((line) => outputLines.push(line));
    await manager.startEngine();
    manager.sendCommand("uci");
    fakeProcess.stdout.emit("data", "uciok\nreadyok\n");
    manager.stopEngine();

    expect(fakeProcess.spawnArgs?.command.endsWith("pikafish.exe")).toBe(true);
    expect(fakeProcess.spawnArgs?.options.windowsHide).toBe(true);
    expect(fakeProcess.stdin.writes).toEqual([
      "setoption name Threads value 4\n",
      "setoption name Hash value 512\n",
      "uci\n",
      "quit\n"
    ]);
    expect(outputLines).toEqual(["uciok", "readyok"]);
    expect(fakeProcess.killed).toBe(true);
  });
});

class FakeChildProcess extends EventEmitter {
  readonly stdout = new FakeStream();
  readonly stderr = new FakeStream();
  readonly stdin = {
    writes: [] as string[],
    write: (command: string) => {
      this.stdin.writes.push(command);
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
