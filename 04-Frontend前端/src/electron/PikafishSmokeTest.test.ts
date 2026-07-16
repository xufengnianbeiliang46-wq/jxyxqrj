import { EventEmitter } from "node:events";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { runPikafishSmokeTest } from "../../../03-Desktop客户端/src/main/PikafishSmokeTest";
import { XiangQiEngineAdapter } from "../engine/XiangQiEngineAdapter";

const enginePath = resolve(process.cwd(), "../engines/pikafish.exe");
const runIfEngineExists = existsSync(enginePath) ? it : it.skip;

describe("PikafishSmokeTest", () => {
  it("runs the UCI smoke flow against a spawned process", async () => {
    const fakeProcess = new FakeChildProcess();
    const result = await runPikafishSmokeTest({
      enginePath: "C:/project/engines/pikafish.exe",
      fen: "test-fen",
      depth: 10,
      timeoutMs: 1000,
      exists: () => true,
      spawnProcess: (command, args, options) => {
        fakeProcess.spawnArgs = { command, args, options };
        queueMicrotask(() => fakeProcess.emit("spawn"));
        return fakeProcess as never;
      }
    });

    expect(result).toMatchObject({
      ok: true,
      version: "Pikafish Smoke",
      depth: 10,
      bestMove: "h2e2"
    });
    expect(fakeProcess.stdin.writes).toEqual([
      "uci\n",
      "isready\n",
      "position fen test-fen\n",
      "go depth 10\n",
      "quit\n"
    ]);
    expect(fakeProcess.spawnArgs?.options.windowsHide).toBe(true);
    expect(fakeProcess.killed).toBe(true);
  });

  it("returns a skipped-compatible result when pikafish.exe is missing", async () => {
    const result = await runPikafishSmokeTest({
      enginePath: "C:/project/engines/pikafish.exe",
      fen: "test-fen",
      exists: () => false
    });

    expect(result).toMatchObject({
      ok: false,
      version: "unknown",
      bestMove: null
    });
    expect(result.error).toContain("未检测到AI引擎文件");
  });

  runIfEngineExists("starts the real pikafish.exe and returns bestmove at depth 10", async () => {
    const fen = new XiangQiEngineAdapter().getBoardState().fen;

    const result = await runPikafishSmokeTest({
      enginePath,
      fen,
      depth: 10,
      timeoutMs: 30000
    });

    expect(result.ok).toBe(true);
    expect(result.version).toMatch(/Pikafish/i);
    expect(result.lines).toContain("uciok");
    expect(result.lines).toContain("readyok");
    expect(result.bestMove).toMatch(/^[a-i][0-9][a-i][0-9]/);
  }, 40000);
});

class FakeChildProcess extends EventEmitter {
  readonly stdout = new FakeStream();
  readonly stderr = new FakeStream();
  readonly stdin = {
    writes: [] as string[],
    write: (command: string) => {
      this.stdin.writes.push(command);
      if (command === "uci\n") {
        queueMicrotask(() => this.stdout.emit("data", "id name Pikafish Smoke\nuciok\n"));
      }
      if (command === "isready\n") {
        queueMicrotask(() => this.stdout.emit("data", "readyok\n"));
      }
      if (command === "go depth 10\n") {
        queueMicrotask(() => this.stdout.emit("data", "info depth 10 score cp 12 pv h2e2\nbestmove h2e2\n"));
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
