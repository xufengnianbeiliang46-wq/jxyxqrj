import { EventEmitter } from "node:events";
import { describe, expect, it } from "vitest";
import { EngineInstaller } from "../../../03-Desktop客户端/src/main/EngineInstaller";
import { EngineManager } from "../../../03-Desktop客户端/src/main/EngineManager";
import type { EngineRuntimeConfig } from "../../../03-Desktop客户端/src/main/engine.config";

const config: EngineRuntimeConfig = {
  path: "./engines/pikafish.exe",
  depth: 18,
  threads: 4,
  hash: 512,
  multiPV: 3
};

describe("EngineInstaller", () => {
  it("reports missing engine status", () => {
    const existing = new Set<string>();
    const manager = new EngineManager({ config, cwd: "C:/project", exists: (path) => existing.has(path) });
    const installer = new EngineInstaller({ manager, exists: (path) => existing.has(path) });

    expect(installer.getEngineStatus()).toMatchObject({
      installed: false,
      available: false,
      fileValid: false,
      installRequired: true,
      message: "未检测到 engines/pikafish.exe"
    });
  });

  it("installs engine binary from a source path", () => {
    const existing = new Set(["C:\\download\\pikafish.exe"]);
    const copied: Array<[string, string]> = [];
    const manager = new EngineManager({ config, cwd: "C:/project", exists: (path) => existing.has(path) });
    const installer = new EngineInstaller({
      manager,
      exists: (path) => existing.has(path),
      mkdir: (path) => existing.add(path),
      copyFile: (source, target) => {
        copied.push([source, target]);
        existing.add(target);
      }
    });

    const status = installer.installEngine("C:\\download\\pikafish.exe");

    expect(copied).toEqual([["C:\\download\\pikafish.exe", "C:\\project\\engines\\pikafish.exe"]]);
    expect(status).toMatchObject({
      installed: true,
      available: false,
      installRequired: false,
      fileValid: undefined,
      message: "Pikafish引擎已安装"
    });
  });

  it("rejects non-exe engine source files before copying", () => {
    const existing = new Set(["C:\\download\\pikafish.txt"]);
    const copied: Array<[string, string]> = [];
    const manager = new EngineManager({ config, cwd: "C:/project", exists: (path) => existing.has(path) });
    const installer = new EngineInstaller({
      manager,
      exists: (path) => existing.has(path),
      copyFile: (source, target) => {
        copied.push([source, target]);
      }
    });

    const status = installer.installEngine("C:\\download\\pikafish.txt");

    expect(copied).toEqual([]);
    expect(status).toMatchObject({
      installed: false,
      available: false,
      fileValid: false,
      message: "请选择有效的 Windows 可执行文件（.exe）"
    });
  });

  it("verifies UCI communication and reads engine version", async () => {
    const existing = new Set(["C:\\project\\engines\\pikafish.exe"]);
    const fakeProcess = new FakeChildProcess();
    const manager = new EngineManager({ config, cwd: "C:/project", exists: (path) => existing.has(path) });
    const installer = new EngineInstaller({
      manager,
      exists: (path) => existing.has(path),
      timeoutMs: 1000,
      spawnProcess: () => {
        queueMicrotask(() => {
          fakeProcess.emit("spawn");
          fakeProcess.stdout.emit("data", "id name Pikafish Test\nuciok\nreadyok\n");
        });
        return fakeProcess as never;
      }
    });

    const status = await installer.verifyEngine();

    expect(fakeProcess.stdin.writes).toEqual(["uci\n", "isready\n"]);
    expect(status).toMatchObject({
      ok: true,
      available: true,
      fileValid: true,
      uciOk: true,
      readyOk: true,
      version: "Pikafish Test",
      message: "Pikafish UCI通信验证通过"
    });
    expect(installer.getEngineStatus().version).toBe("Pikafish Test");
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

  kill(): boolean {
    return true;
  }
}

class FakeStream extends EventEmitter {
  setEncoding(_encoding: BufferEncoding): void {
    return undefined;
  }
}
