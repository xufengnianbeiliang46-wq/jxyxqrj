import { describe, expect, it } from "vitest";
import {
  PikafishEngine,
  buildGoDepthCommand,
  buildPositionCommand,
  parseBestMoveLine,
  parseUciInfoLine,
  type UciTransport
} from "./PikafishEngine";

describe("PikafishEngine", () => {
  it("builds UCI commands for position and depth search", () => {
    const fen = "9/9/9/9/9/9/9/9/9/9 r - - 0 1";

    expect(buildPositionCommand(fen)).toBe(`position fen ${fen}`);
    expect(buildGoDepthCommand(16)).toBe("go depth 16");
  });

  it("parses bestmove and score information from UCI output", () => {
    const info = parseUciInfoLine("info depth 25 score cp 35 nodes 123 pv h2e2 h9g7");

    expect(parseBestMoveLine("bestmove h2e2 ponder h9g7")).toBe("h2e2");
    expect(info.depth).toBe(25);
    expect(info.score).toEqual({
      type: "cp",
      value: 35,
      display: "+0.35"
    });
    expect(info.principalVariation).toEqual(["h2e2", "h9g7"]);
  });

  it("runs a full UCI analysis flow through a transport", async () => {
    const transport = new FakeUciTransport();
    const engine = new PikafishEngine(transport);
    const fen = "9/9/9/9/9/9/9/9/9/9 r - - 0 1";

    const analysis = await engine.analyzePosition(fen, { depth: 12, timeoutMs: 1000 });

    expect(transport.commands).toEqual([
      "uci",
      "isready",
      `position fen ${fen}`,
      "go depth 12"
    ]);
    expect(analysis.bestMove).toBe("h2e2");
    expect(analysis.depth).toBe(12);
    expect(analysis.score?.display).toBe("-0.24");
    expect(analysis.principalVariation).toEqual(["h2e2", "h9g7"]);
  });
});

class FakeUciTransport implements UciTransport {
  readonly commands: string[] = [];
  private readonly handlers = new Set<(line: string) => void>();

  async start(): Promise<void> {
    return undefined;
  }

  async stop(): Promise<void> {
    return undefined;
  }

  send(command: string): void {
    this.commands.push(command);

    if (command === "uci") {
      this.emit("uciok");
    }

    if (command === "isready") {
      this.emit("readyok");
    }

    if (command.startsWith("go depth")) {
      this.emit("info depth 12 score cp -24 pv h2e2 h9g7");
      this.emit("bestmove h2e2 ponder h9g7");
    }
  }

  onLine(handler: (line: string) => void): () => void {
    this.handlers.add(handler);
    return () => this.handlers.delete(handler);
  }

  private emit(line: string): void {
    this.handlers.forEach((handler) => handler(line));
  }
}
