import { describe, expect, it } from "vitest";
import { AnalysisCache, createAnalysisCacheKey, type AnalysisCacheStorage } from "./AnalysisCache";
import type { EngineAnalysisRequest, EngineAnalysisResult } from "./EngineAdapter";

describe("AnalysisCache", () => {
  it("generates stable keys from FEN and engine parameters", () => {
    const baseRequest = createRequest({ fen: "fen-a", depth: 18, threads: 4, hash: 512, multiPV: 3 });

    expect(createAnalysisCacheKey(baseRequest)).toBe(createAnalysisCacheKey({ ...baseRequest }));
    expect(createAnalysisCacheKey(baseRequest)).not.toBe(createAnalysisCacheKey({ ...baseRequest, depth: 10 }));
    expect(createAnalysisCacheKey(baseRequest)).not.toBe(createAnalysisCacheKey({ ...baseRequest, moveTimeMs: 1800 }));
    expect(createAnalysisCacheKey(baseRequest)).not.toBe(createAnalysisCacheKey({ ...baseRequest, fen: "fen-b" }));
    expect(createAnalysisCacheKey(baseRequest)).not.toBe(createAnalysisCacheKey({ ...baseRequest, multiPV: 1 }));
  });

  it("stores and restores Pikafish analysis results", () => {
    const storage = new MemoryStorage();
    const cache = new AnalysisCache(storage);
    const request = createRequest({ fen: "fen-cache", depth: 18, threads: 4, hash: 512, multiPV: 3 });
    const result = createResult("fen-cache", 35);

    cache.set(request, result);

    expect(cache.size()).toBe(1);
    expect(cache.get(request)).toMatchObject({
      fen: "fen-cache",
      bestMove: "h2e2",
      evaluation: "+0.35",
      depth: 18,
      nodes: 3000,
      nps: 120000,
      hashfull: 25
    });

    cache.clear();
    expect(cache.size()).toBe(0);
    expect(cache.get(request)).toBeNull();
  });
});

function createRequest(request: EngineAnalysisRequest): EngineAnalysisRequest {
  return request;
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
    nodes: 3000,
    nps: 120000,
    hashfull: 25,
    thinkingTimeMs: 42,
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
        nodes: 3000,
        nps: 120000,
        hashfull: 25,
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
