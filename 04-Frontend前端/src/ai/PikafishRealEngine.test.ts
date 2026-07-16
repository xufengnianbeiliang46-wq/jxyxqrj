import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { PikafishProcessManager } from "../../../03-Desktop客户端/src/main/PikafishProcessManager";
import { XiangQiEngineAdapter } from "../engine/XiangQiEngineAdapter";
import { PikafishEngine, type UciTransport } from "./PikafishEngine";

const enginePath = resolve(process.cwd(), "../engines/pikafish.exe");
const runIfEngineExists = existsSync(enginePath) ? it : it.skip;

describe("Pikafish real engine smoke test", () => {
  runIfEngineExists("starts pikafish.exe and returns bestmove at depth 10", async () => {
    const manager = new PikafishProcessManager({
      path: enginePath,
      depth: 10,
      threads: 1,
      hash: 64,
      multiPV: 1
    });
    const engine = new PikafishEngine(new ProcessManagerTransport(manager));
    const fen = new XiangQiEngineAdapter().getBoardState().fen;

    try {
      const analysis = await engine.analyzePosition(fen, {
        depth: 10,
        timeoutMs: 30000
      });

      expect(analysis.bestMove).toMatch(/^[a-i][0-9][a-i][0-9]/);
    } finally {
      await engine.stop();
    }
  }, 40000);
});

class ProcessManagerTransport implements UciTransport {
  constructor(private readonly manager: PikafishProcessManager) {}

  async start(): Promise<void> {
    await this.manager.startEngine();
  }

  async stop(): Promise<void> {
    this.manager.stopEngine();
  }

  send(command: string): void {
    this.manager.sendCommand(command);
  }

  onLine(handler: (line: string) => void): () => void {
    return this.manager.onOutput(handler);
  }
}
