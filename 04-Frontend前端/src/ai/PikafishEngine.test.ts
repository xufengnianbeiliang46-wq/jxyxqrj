import { describe, expect, it, vi } from "vitest";
import {
  PikafishEngine,
  buildGoCommand,
  buildGoDepthCommand,
  buildPositionCommand,
  getFenSideToMove,
  normalizeFenSideToMove,
  parseBestMoveLine,
  parseUciMove,
  parseUciInfoLine,
  positionsToUciMove,
  type UciTransport
} from "./PikafishEngine";

describe("PikafishEngine", () => {
  it("builds UCI commands for position and depth search", () => {
    const fen = "9/9/9/9/9/9/9/9/9/9 w - - 0 1";

    expect(buildPositionCommand(fen)).toBe(`position fen ${fen}`);
    expect(buildGoDepthCommand(16)).toBe("go depth 16");
    expect(buildGoCommand(16, 1500)).toBe("go depth 16 movetime 1500");
  });

  it("normalizes red side-to-move to Pikafish w and keeps black as b", () => {
    expect(getFenSideToMove("9/9/9/9/9/9/9/9/9/9 r - - 0 1")).toBe("w");
    expect(getFenSideToMove("9/9/9/9/9/9/9/9/9/9 w - - 0 1")).toBe("w");
    expect(getFenSideToMove("9/9/9/9/9/9/9/9/9/9 red - - 0 1")).toBe("w");
    expect(getFenSideToMove("9/9/9/9/9/9/9/9/9/9 b - - 0 1")).toBe("b");
    expect(normalizeFenSideToMove("9/9/9/9/9/9/9/9/9/9 r - - 0 1")).toBe("9/9/9/9/9/9/9/9/9/9 w - - 0 1");
    expect(normalizeFenSideToMove("9/9/9/9/9/9/9/9/9/9 b - - 0 1")).toBe("9/9/9/9/9/9/9/9/9/9 b - - 0 1");
  });

  it("parses bestmove and score information from UCI output", () => {
    const info = parseUciInfoLine("info depth 25 multipv 2 score cp 35 nodes 123 nps 456 hashfull 37 pv h2e2 h9g7");

    expect(parseBestMoveLine("bestmove h2e2 ponder h9g7")).toBe("h2e2");
    expect(info.depth).toBe(25);
    expect(info.multiPV).toBe(2);
    expect(info.score).toEqual({
      type: "cp",
      value: 35,
      display: "+0.35"
    });
    expect(info.nodes).toBe(123);
    expect(info.nps).toBe(456);
    expect(info.hashfull).toBe(37);
    expect(info.principalVariation).toEqual(["h2e2", "h9g7"]);
  });

  it("parses mate scores from UCI output", () => {
    const info = parseUciInfoLine("info depth 18 score mate -3 pv h2e2 h9g7");

    expect(info.score).toEqual({
      type: "mate",
      value: -3,
      display: "M-3"
    });
  });

  it("converts Pikafish file/rank moves to board row/col coordinates", () => {
    expect(parseUciMove("h2e2")).toEqual({
      from: { x: 7, y: 7 },
      to: { x: 4, y: 7 }
    });
    expect(parseUciMove("h7e7")).toEqual({
      from: { x: 7, y: 2 },
      to: { x: 4, y: 2 }
    });
    expect(positionsToUciMove({ x: 7, y: 7 }, { x: 4, y: 7 })).toBe("h2e2");
    expect(positionsToUciMove({ x: 7, y: 2 }, { x: 4, y: 2 })).toBe("h7e7");
  });

  it("runs a full UCI analysis flow through a transport", async () => {
    const infoSpy = vi.spyOn(console, "info").mockImplementation(() => undefined);
    const transport = new FakeUciTransport();
    const engine = new PikafishEngine(transport);
    const fen = "9/9/9/9/9/9/9/9/9/9 r - - 0 1";

    try {
      const analysis = await engine.analyzePosition(fen, { depth: 12, timeoutMs: 1000 });

      expect(transport.commands).toEqual([
        "uci",
        "isready",
        "position fen 9/9/9/9/9/9/9/9/9/9 w - - 0 1",
        "go depth 12"
      ]);
      expect(infoSpy).toHaveBeenCalledWith("[PikafishEngine] analyzePosition side sync", {
        currentSide: "r",
        fen: "9/9/9/9/9/9/9/9/9/9 w - - 0 1",
        expectedSide: "w"
      });
      expect(analysis.fen).toBe("9/9/9/9/9/9/9/9/9/9 w - - 0 1");
      expect(analysis.bestMove).toBe("h2e2");
      expect(analysis.depth).toBe(12);
      expect(analysis.score?.display).toBe("-0.24");
      expect(analysis.nodes).toBe(24000);
      expect(analysis.nps).toBe(120000);
      expect(analysis.hashfull).toBe(42);
      expect(analysis.principalVariation).toEqual(["h2e2", "h9g7"]);
      expect(analysis.variations).toHaveLength(3);
    } finally {
      infoSpy.mockRestore();
    }
  });

  it("applies analysis settings and collects MultiPV lines", async () => {
    const infoSpy = vi.spyOn(console, "info").mockImplementation(() => undefined);
    const transport = new FakeUciTransport();
    const engine = new PikafishEngine(transport);
    const fen = "9/9/9/9/9/9/9/9/9/9 w - - 0 1";

    try {
      const analysis = await engine.analyzePosition(fen, {
        depth: 18,
        moveTimeMs: 2500,
        threads: 4,
        hash: 512,
        multiPV: 3,
        timeoutMs: 1000
      });

      expect(transport.commands).toEqual([
        "uci",
        "isready",
        "setoption name Threads value 4",
        "setoption name Hash value 512",
        "setoption name MultiPV value 3",
        `position fen ${fen}`,
        "go depth 18 movetime 2500"
      ]);
      expect(analysis.variations.map((line) => line.rank)).toEqual([1, 2, 3]);
      expect(analysis.variations[1].score?.display).toBe("+0.18");
      expect(analysis.variations[2].score?.display).toBe("M6");
    } finally {
      infoSpy.mockRestore();
    }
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
      this.emit("info depth 12 multipv 1 score cp -24 nodes 24000 nps 120000 hashfull 42 pv h2e2 h9g7");
      this.emit("info depth 12 multipv 2 score cp 18 nodes 23000 nps 115000 hashfull 40 pv b0c2 b9c7");
      this.emit("info depth 12 multipv 3 score mate 6 nodes 22000 nps 110000 hashfull 39 pv h0g2 h9g7");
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
