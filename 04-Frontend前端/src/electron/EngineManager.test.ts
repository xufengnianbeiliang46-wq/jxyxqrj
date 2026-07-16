import { describe, expect, it } from "vitest";
import { EngineManager, resolveEngineCandidates, resolveEnginePath } from "../../../03-Desktop客户端/src/main/EngineManager";
import type { EngineRuntimeConfig } from "../../../03-Desktop客户端/src/main/engine.config";

const config: EngineRuntimeConfig = {
  path: "./engines/pikafish.exe",
  depth: 18,
  threads: 4,
  hash: 512,
  multiPV: 3
};

describe("EngineManager", () => {
  it("resolves development and production engine candidates", () => {
    const candidates = resolveEngineCandidates(config, {
      cwd: "C:/project",
      resourcesPath: "C:/app/resources",
      executablePath: "C:/app/jxy.exe"
    });

    expect(candidates).toEqual([
      "C:\\app\\resources\\engines\\pikafish.exe",
      "C:\\project\\engines\\pikafish.exe",
      "C:\\app\\engines\\pikafish.exe"
    ]);
  });

  it("uses the first existing candidate", () => {
    const path = resolveEnginePath(config, {
      cwd: "C:/project",
      resourcesPath: "C:/app/resources",
      executablePath: "C:/app/jxy.exe",
      exists: (candidate) => candidate.includes("project")
    });

    expect(path).toBe("C:\\project\\engines\\pikafish.exe");
  });

  it("resolves the workspace engines directory when started from the frontend project", () => {
    const path = resolveEnginePath(config, {
      cwd: "C:/project/04-Frontend前端",
      resourcesPath: undefined,
      executablePath: "C:/project/04-Frontend前端/node.exe",
      exists: (candidate) => candidate === "C:\\project\\engines\\pikafish.exe"
    });

    expect(path).toBe("C:\\project\\engines\\pikafish.exe");
  });

  it("returns a readable error when the engine file is missing", () => {
    const manager = new EngineManager({
      config,
      cwd: "C:/project",
      exists: () => false
    });

    expect(manager.getStatus()).toMatchObject({
      installed: false,
      running: false,
      error: "未检测到AI引擎文件：C:\\project\\engines\\pikafish.exe"
    });
  });

  it("returns installed status and learns version from UCI output", () => {
    const processManager = new FakeProcessManager();
    const manager = new EngineManager({
      config,
      processManager,
      cwd: "C:/project",
      exists: () => true
    });

    processManager.emitOutput("id name Pikafish NNUE 2026");

    expect(manager.getStatus()).toMatchObject({
      installed: true,
      version: "Pikafish NNUE 2026",
      running: true
    });
  });
});

class FakeProcessManager {
  private outputHandler: ((line: string) => void) | null = null;

  isRunning(): boolean {
    return true;
  }

  sendCommand(_command: string): void {
    return undefined;
  }

  onOutput(handler: (line: string) => void): () => void {
    this.outputHandler = handler;
    return () => {
      this.outputHandler = null;
    };
  }

  emitOutput(line: string): void {
    this.outputHandler?.(line);
  }
}
