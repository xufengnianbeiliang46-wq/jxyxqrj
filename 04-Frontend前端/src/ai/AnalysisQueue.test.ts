import { describe, expect, it } from "vitest";
import { AnalysisQueue } from "./AnalysisQueue";
import type { EngineAdapter, EngineAnalysisRequest, EngineAnalysisResult } from "./EngineAdapter";

describe("AnalysisQueue", () => {
  it("processes queued analysis tasks in order", async () => {
    const adapter = new FakeEngineAdapter();
    const queue = new AnalysisQueue(adapter);
    const firstTask = queue.addTask({ fen: "fen-a", depth: 8 });
    const secondTask = queue.addTask({ fen: "fen-b", depth: 12 });

    await queue.processQueue();

    await expect(firstTask.promise).resolves.toMatchObject({ fen: "fen-a", bestMove: "best-fen-a" });
    await expect(secondTask.promise).resolves.toMatchObject({ fen: "fen-b", depth: 12 });
    expect(adapter.requests.map((request) => request.fen)).toEqual(["fen-a", "fen-b"]);
    expect(queue.getPendingCount()).toBe(0);
  });

  it("cancels pending tasks before processing", async () => {
    const adapter = new FakeEngineAdapter();
    const queue = new AnalysisQueue(adapter);
    const task = queue.addTask({ fen: "fen-c", depth: 10 });

    expect(queue.cancelTask(task.id)).toBe(true);
    await expect(task.promise).rejects.toThrow("分析任务已取消");

    await queue.processQueue();

    expect(adapter.requests).toEqual([]);
  });
});

class FakeEngineAdapter implements EngineAdapter {
  readonly requests: EngineAnalysisRequest[] = [];
  private latest: EngineAnalysisResult | null = null;

  async analyze(request: EngineAnalysisRequest): Promise<EngineAnalysisResult> {
    this.requests.push(request);
    this.latest = {
      fen: request.fen,
      bestMove: `best-${request.fen}`,
      evaluation: "+0.12",
      score: {
        type: "cp",
        value: 12,
        display: "+0.12"
      },
      depth: request.depth ?? null,
      nodes: 1000,
      nps: 5000,
      thinkingTimeMs: 20,
      principalVariation: [`best-${request.fen}`],
      variations: [
        {
          rank: 1,
          depth: request.depth ?? null,
          score: {
            type: "cp",
            value: 12,
            display: "+0.12"
          },
          nodes: 1000,
          nps: 5000,
          moves: [`best-${request.fen}`]
        }
      ],
      source: "pikafish",
      rawLines: []
    };

    return this.latest;
  }

  getBestMove(): string | null {
    return this.latest?.bestMove ?? null;
  }

  getEvaluation(): string | null {
    return this.latest?.evaluation ?? null;
  }
}
