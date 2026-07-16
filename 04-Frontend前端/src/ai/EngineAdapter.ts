import { PikafishEngine, type PikafishAnalysis, type UciPrincipalVariation, type UciScore } from "./PikafishEngine";

export interface EngineAnalysisRequest {
  fen: string;
  depth?: number;
  moveTimeMs?: number;
  threads?: number;
  hash?: number;
  multiPV?: number;
  signal?: AbortSignal;
}

export interface EngineAnalysisResult {
  fen: string;
  bestMove: string | null;
  evaluation: string | null;
  score: UciScore | null;
  depth: number | null;
  nodes: number | null;
  nps: number | null;
  hashfull: number | null;
  thinkingTimeMs: number;
  principalVariation: string[];
  variations: UciPrincipalVariation[];
  source: "pikafish";
  rawLines: string[];
}

export interface EngineAdapter {
  analyze(request: EngineAnalysisRequest): Promise<EngineAnalysisResult>;
  getBestMove(): string | null;
  getEvaluation(): string | null;
}

export class PikafishEngineAdapter implements EngineAdapter {
  private latestAnalysis: EngineAnalysisResult | null = null;

  constructor(private readonly engine: PikafishEngine) {}

  async analyze(request: EngineAnalysisRequest): Promise<EngineAnalysisResult> {
    const analysis = await this.engine.analyzePosition(request.fen, {
      depth: request.depth,
      moveTimeMs: request.moveTimeMs,
      threads: request.threads,
      hash: request.hash,
      multiPV: request.multiPV,
      signal: request.signal
    });
    this.latestAnalysis = mapPikafishAnalysis(analysis);

    return this.latestAnalysis;
  }

  getBestMove(): string | null {
    return this.latestAnalysis?.bestMove ?? null;
  }

  getEvaluation(): string | null {
    return this.latestAnalysis?.evaluation ?? null;
  }

  async start(): Promise<void> {
    await this.engine.start();
  }

  async stop(): Promise<void> {
    await this.engine.stop();
  }
}

export class UnavailableEngineAdapter implements EngineAdapter {
  async analyze(): Promise<EngineAnalysisResult> {
    throw new Error("未连接Pikafish引擎");
  }

  getBestMove(): string | null {
    return null;
  }

  getEvaluation(): string | null {
    return null;
  }
}

export function mapPikafishAnalysis(analysis: PikafishAnalysis): EngineAnalysisResult {
  return {
    fen: analysis.fen,
    bestMove: analysis.bestMove,
    evaluation: analysis.score?.display ?? null,
    score: analysis.score,
    depth: analysis.depth,
    nodes: analysis.nodes,
    nps: analysis.nps,
    hashfull: analysis.hashfull,
    thinkingTimeMs: analysis.thinkingTimeMs,
    principalVariation: analysis.principalVariation,
    variations: analysis.variations,
    source: "pikafish",
    rawLines: analysis.rawLines
  };
}
