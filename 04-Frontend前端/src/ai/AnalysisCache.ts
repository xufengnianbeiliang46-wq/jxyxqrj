import type { EngineAnalysisRequest, EngineAnalysisResult } from "./EngineAdapter";

const storageKey = "jxy.ai.analysis.cache.v1";
const maxEntries = 500;

export interface CachedAnalysisValue {
  evaluation: string | null;
  bestMove: string | null;
  principalVariation: string[];
  variations: EngineAnalysisResult["variations"];
  depth: number | null;
  nodes: number | null;
  nps: number | null;
  hashfull: number | null;
  thinkingTimeMs: number;
  score: EngineAnalysisResult["score"];
  rawLines: string[];
  source: "pikafish";
}

export interface AnalysisCacheStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export class AnalysisCache {
  constructor(
    private readonly storage: AnalysisCacheStorage = getDefaultStorage(),
    private readonly key = storageKey
  ) {}

  get(request: EngineAnalysisRequest): EngineAnalysisResult | null {
    const cache = this.readCache();
    const entry = cache[createAnalysisCacheKey(request)];

    if (!entry) {
      return null;
    }

    return {
      fen: request.fen,
      ...entry
    };
  }

  set(request: EngineAnalysisRequest, result: EngineAnalysisResult): void {
    const cache = this.readCache();
    const cacheKey = createAnalysisCacheKey(request);
    const nextCache = {
      [cacheKey]: toCachedValue(result),
      ...cache
    };
    const limitedCache = Object.fromEntries(Object.entries(nextCache).slice(0, maxEntries));
    this.storage.setItem(this.key, JSON.stringify(limitedCache));
  }

  clear(): void {
    this.storage.removeItem(this.key);
  }

  size(): number {
    return Object.keys(this.readCache()).length;
  }

  private readCache(): Record<string, CachedAnalysisValue> {
    const raw = this.storage.getItem(this.key);

    if (!raw) {
      return {};
    }

    try {
      return JSON.parse(raw) as Record<string, CachedAnalysisValue>;
    } catch {
      return {};
    }
  }
}

export function createAnalysisCacheKey(request: Pick<EngineAnalysisRequest, "fen" | "depth" | "moveTimeMs" | "threads" | "hash" | "multiPV">): string {
  return stableHash(
    JSON.stringify({
      fen: request.fen,
      depth: request.depth ?? 0,
      moveTimeMs: request.moveTimeMs ?? 0,
      threads: request.threads ?? 0,
      hash: request.hash ?? 0,
      multiPV: request.multiPV ?? 0
    })
  );
}

function toCachedValue(result: EngineAnalysisResult): CachedAnalysisValue {
  return {
    evaluation: result.evaluation,
    bestMove: result.bestMove,
    principalVariation: result.principalVariation,
    variations: result.variations,
    depth: result.depth,
    nodes: result.nodes,
    nps: result.nps,
    hashfull: result.hashfull,
    thinkingTimeMs: result.thinkingTimeMs,
    score: result.score,
    rawLines: result.rawLines,
    source: result.source
  };
}

function stableHash(value: string): string {
  let hash = 2166136261;

  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }

  return `analysis-${(hash >>> 0).toString(16)}`;
}

function getDefaultStorage(): AnalysisCacheStorage {
  if (typeof localStorage !== "undefined") {
    return localStorage;
  }

  return new MemoryAnalysisCacheStorage();
}

class MemoryAnalysisCacheStorage implements AnalysisCacheStorage {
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
