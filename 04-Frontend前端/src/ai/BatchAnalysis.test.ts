import { describe, expect, it } from "vitest";
import type { MoveRecord, Piece } from "../engine/XiangQiEngineAdapter";
import type { GameRecord } from "../game/GameRecord";
import { AnalysisCache, type AnalysisCacheStorage } from "./AnalysisCache";
import { BatchAnalysis, classifyEvaluationDelta, type BatchAnalysisProgress } from "./BatchAnalysis";
import type { EngineAdapter, EngineAnalysisRequest, EngineAnalysisResult } from "./EngineAdapter";

describe("BatchAnalysis", () => {
  it("analyzes game moves sequentially and classifies move quality", async () => {
    const adapter = new SequenceEngineAdapter([
      createResult("fen-0", 20),
      createResult("fen-0-after", 10),
      createResult("fen-1", 340)
    ]);
    const batch = new BatchAnalysis(adapter, new AnalysisCache(new MemoryStorage()));
    const progress: BatchAnalysisProgress[] = [];

    const reviews = await batch.start(createGame(), { depth: 18, threads: 4, hash: 512, multiPV: 3 }, (item) => {
      progress.push(item);
    });

    expect(adapter.requests.map((request) => request.fen)).toEqual(["fen-0", "fen-0-after", "fen-1-after"]);
    expect(adapter.requests[0]).toMatchObject({ depth: 18, threads: 4, hash: 512, multiPV: 3 });
    expect(reviews).toHaveLength(2);
    expect(reviews[0]).toMatchObject({
      moveNumber: 1,
      userMove: "炮二平五",
      severity: "good",
      category: "good",
      evaluationBefore: 20,
      evaluationAfter: 10,
      depth: 18,
      principalVariation: ["h2e2", "h9g7"]
    });
    expect(reviews[1]).toMatchObject({
      moveNumber: 2,
      userMove: "马8进7",
      severity: "blunder",
      category: "blunder",
      evaluationBefore: 10,
      evaluationAfter: 340
    });
    expect(progress[progress.length - 1]).toMatchObject({ status: "completed", currentMove: 2 });
  });

  it("uses cached analysis before calling the engine", async () => {
    const cache = new AnalysisCache(new MemoryStorage());
    cache.set({ fen: "fen-0", depth: 18, threads: 4, hash: 512, multiPV: 3 }, createResult("fen-0", 64));
    const adapter = new SequenceEngineAdapter([createResult("fen-0-after", 54)]);
    const batch = new BatchAnalysis(adapter, cache);

    const reviews = await batch.start(createGame([createMove("red-cannon", "red", "cannon", { x: 7, y: 7 }, { x: 4, y: 7 }, "red", "fen-0")]), {
      depth: 18,
      threads: 4,
      hash: 512,
      multiPV: 3
    });

    expect(adapter.requests.map((request) => request.fen)).toEqual(["fen-0-after"]);
    expect(reviews[0]).toMatchObject({
      userMove: "炮二平五",
      evaluationBefore: 64,
      evaluationAfter: 54
    });
  });

  it("cancels a running batch task through AbortSignal", async () => {
    const adapter = new SlowEngineAdapter();
    const batch = new BatchAnalysis(adapter, new AnalysisCache(new MemoryStorage()));
    const analysis = batch.start(createGame([createMove("red-cannon", "red", "cannon", { x: 7, y: 7 }, { x: 4, y: 7 }, "red", "fen-0")]), {
      depth: 18
    });

    await adapter.started;
    batch.cancel();
    adapter.finish();

    await expect(analysis).resolves.toEqual([]);
    expect(batch.getStatus()).toBe("cancelled");
    expect(adapter.signalAborted).toBe(true);
  });

  it("labels evaluation drops with professional review severities", () => {
    expect(classifyEvaluationDelta(140)).toBe("best");
    expect(classifyEvaluationDelta(60)).toBe("excellent");
    expect(classifyEvaluationDelta(20)).toBe("good");
    expect(classifyEvaluationDelta(-41)).toBe("inaccuracy");
    expect(classifyEvaluationDelta(-150)).toBe("mistake");
    expect(classifyEvaluationDelta(-301)).toBe("blunder");
    expect(classifyEvaluationDelta(-501)).toBe("critical");
    expect(classifyEvaluationDelta(-900, true)).toBe("best");
  });
});

function createGame(moves: MoveRecord[] = [
  createMove("red-cannon", "red", "cannon", { x: 7, y: 7 }, { x: 4, y: 7 }, "red", "fen-0"),
  createMove("black-knight", "black", "knight", { x: 7, y: 0 }, { x: 6, y: 2 }, "black", "fen-1")
]): GameRecord {
  return {
    id: "game-batch",
    createdAt: "2026-07-16T00:00:00.000Z",
    redPlayerName: "红方",
    blackPlayerName: "黑方",
    currentFen: "fen-current",
    initialFen: "fen-0",
    moves,
    result: "ongoing",
    note: "批量复盘测试"
  };
}

function createMove(
  id: string,
  color: Piece["color"],
  type: Piece["type"],
  from: MoveRecord["from"],
  to: MoveRecord["to"],
  previousSideToMove: MoveRecord["previousSideToMove"],
  fenBefore: string
): MoveRecord {
  return {
    move: { from, to },
    from,
    to,
    piece: { id, color, type },
    captured: null,
    timestamp: Date.now(),
    previousSideToMove,
    previousMoveNumber: 1,
    fenBefore,
    fenAfter: `${fenBefore}-after`
  };
}

function createResult(fen: string, score: number): EngineAnalysisResult {
  return {
    fen,
    bestMove: "h2e2",
    evaluation: formatScore(score),
    score: {
      type: "cp",
      value: score,
      display: formatScore(score)
    },
    depth: 18,
    nodes: 48000,
    nps: 160000,
    hashfull: 30,
    thinkingTimeMs: 75,
    principalVariation: ["h2e2", "h9g7"],
    variations: [
      {
        rank: 1,
        depth: 18,
        score: {
          type: "cp",
          value: score,
          display: formatScore(score)
        },
        nodes: 48000,
        nps: 160000,
        hashfull: 30,
        moves: ["h2e2", "h9g7"]
      }
    ],
    source: "pikafish",
    rawLines: []
  };
}

function formatScore(score: number): string {
  return `${score >= 0 ? "+" : ""}${(score / 100).toFixed(2)}`;
}

class SequenceEngineAdapter implements EngineAdapter {
  readonly requests: EngineAnalysisRequest[] = [];

  constructor(private readonly results: EngineAnalysisResult[]) {}

  async analyze(request: EngineAnalysisRequest): Promise<EngineAnalysisResult> {
    this.requests.push(request);
    const result = this.results.shift();

    if (!result) {
      throw new Error("No fake analysis result configured");
    }

    return {
      ...result,
      fen: request.fen,
      depth: request.depth ?? result.depth
    };
  }

  getBestMove(): string | null {
    return null;
  }

  getEvaluation(): string | null {
    return null;
  }
}

class SlowEngineAdapter implements EngineAdapter {
  private resolveStarted: () => void = () => undefined;
  private resolveAnalysis: () => void = () => undefined;
  signalAborted = false;
  readonly started = new Promise<void>((resolve) => {
    this.resolveStarted = resolve;
  });

  async analyze(request: EngineAnalysisRequest): Promise<EngineAnalysisResult> {
    request.signal?.addEventListener("abort", () => {
      this.signalAborted = true;
    });
    this.resolveStarted();

    await new Promise<void>((resolve) => {
      this.resolveAnalysis = resolve;
    });

    return createResult(request.fen, 20);
  }

  finish(): void {
    this.resolveAnalysis();
  }

  getBestMove(): string | null {
    return null;
  }

  getEvaluation(): string | null {
    return null;
  }
}

class MemoryStorage implements AnalysisCacheStorage {
  private readonly values = new Map<string, string>();

  getItem(key: string): string | null {
    return this.values.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.values.set(key, value);
  }

  removeItem(key: string): void {
    this.values.delete(key);
  }
}
