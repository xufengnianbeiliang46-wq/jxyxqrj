import type { GameRecord } from "../game/GameRecord";
import { moveRecordToNotation } from "../game/MoveNotation";
import { classifyReviewSeverity, createReviewRecord, type ReviewRecord, type ReviewSeverity } from "../review/ReviewRecord";
import { AnalysisCache } from "./AnalysisCache";
import type { EngineAdapter, EngineAnalysisRequest, EngineAnalysisResult } from "./EngineAdapter";

export type BatchAnalysisStatus = "idle" | "running" | "paused" | "cancelled" | "completed" | "failed";

export interface BatchAnalysisOptions {
  depth: number;
  moveTimeMs?: number;
  threads?: number;
  hash?: number;
  multiPV?: number;
}

export interface BatchAnalysisProgress {
  status: BatchAnalysisStatus;
  currentMove: number;
  totalMoves: number;
  latestReview: ReviewRecord | null;
  reviews: ReviewRecord[];
}

export type BatchAnalysisProgressHandler = (progress: BatchAnalysisProgress) => void;

export class BatchAnalysis {
  private status: BatchAnalysisStatus = "idle";
  private pauseResolver: (() => void) | null = null;
  private cancelRequested = false;
  private activeAbortController: AbortController | null = null;

  constructor(
    private readonly adapter: EngineAdapter,
    private readonly cache: AnalysisCache = new AnalysisCache()
  ) {}

  async start(game: GameRecord, options: BatchAnalysisOptions, onProgress?: BatchAnalysisProgressHandler): Promise<ReviewRecord[]> {
    if (this.status === "running" || this.status === "paused") {
      throw new Error("已有AI复盘任务正在执行");
    }

    this.status = "running";
    this.cancelRequested = false;
    const reviews: ReviewRecord[] = [];
    let previousEvaluation = 0;

    this.emit(onProgress, game, 0, reviews, null);

    for (let index = 0; index < game.moves.length; index += 1) {
      await this.waitIfPaused();

      if (this.cancelRequested) {
        this.status = "cancelled";
        this.emit(onProgress, game, index, reviews, lastReview(reviews));
        return reviews;
      }

      const move = game.moves[index];
      const abortController = new AbortController();
      this.activeAbortController = abortController;
      const request: EngineAnalysisRequest = {
        fen: move.fenBefore ?? game.initialFen,
        depth: options.depth,
        moveTimeMs: options.moveTimeMs,
        threads: options.threads,
        hash: options.hash,
        multiPV: options.multiPV,
        signal: abortController.signal
      };
      let analysis: EngineAnalysisResult;

      try {
        analysis = await this.getOrAnalyze(request);
      } catch (error) {
        this.activeAbortController = null;

        if (this.cancelRequested) {
          this.status = "cancelled";
          this.emit(onProgress, game, index, reviews, lastReview(reviews));
          return reviews;
        }

        this.status = "failed";
        this.emit(onProgress, game, index, reviews, lastReview(reviews));
        throw error;
      }

      this.activeAbortController = null;

      if (this.cancelRequested) {
        this.status = "cancelled";
        this.emit(onProgress, game, index, reviews, lastReview(reviews));
        return reviews;
      }

      const evaluationAfter = scoreToCentipawns(analysis) ?? previousEvaluation;
      const evaluationDelta = evaluationAfter - previousEvaluation;
      const moverPerspectiveDelta = move.piece.color === "red" ? evaluationDelta : -evaluationDelta;
      const severity = classifyEvaluationDelta(moverPerspectiveDelta);
      const review = createReviewRecord({
        gameId: game.id,
        moveNumber: index + 1,
        fen: request.fen,
        userMove: moveRecordToNotation(move),
        bestMove: analysis.bestMove ?? "等待AI",
        evaluationBefore: previousEvaluation,
        evaluationAfter,
        explanation: createBatchExplanation(analysis, severity),
        severity
      });

      reviews.push(review);
      previousEvaluation = evaluationAfter;
      this.emit(onProgress, game, index + 1, reviews, review);
    }

    this.status = "completed";
    this.emit(onProgress, game, game.moves.length, reviews, lastReview(reviews));
    return reviews;
  }

  pause(): void {
    if (this.status === "running") {
      this.status = "paused";
    }
  }

  resume(): void {
    if (this.status !== "paused") {
      return;
    }

    this.status = "running";
    this.pauseResolver?.();
    this.pauseResolver = null;
  }

  cancel(): void {
    this.cancelRequested = true;
    this.activeAbortController?.abort();
    this.resume();
  }

  getStatus(): BatchAnalysisStatus {
    return this.status;
  }

  private async getOrAnalyze(request: EngineAnalysisRequest): Promise<EngineAnalysisResult> {
    const cached = this.cache.get(request);

    if (cached) {
      return cached;
    }

    const result = await this.adapter.analyze(request);
    this.cache.set(request, result);
    return result;
  }

  private async waitIfPaused(): Promise<void> {
    if (this.status !== "paused") {
      return;
    }

    await new Promise<void>((resolve) => {
      this.pauseResolver = resolve;
    });
  }

  private emit(
    onProgress: BatchAnalysisProgressHandler | undefined,
    game: GameRecord,
    currentMove: number,
    reviews: ReviewRecord[],
    latestReview: ReviewRecord | null
  ): void {
    onProgress?.({
      status: this.status,
      currentMove,
      totalMoves: game.moves.length,
      latestReview,
      reviews: [...reviews]
    });
  }
}

export function classifyEvaluationDelta(delta: number): ReviewSeverity {
  return classifyReviewSeverity(delta);
}

function scoreToCentipawns(analysis: EngineAnalysisResult): number | null {
  if (!analysis.score) {
    return null;
  }

  if (analysis.score.type === "mate") {
    return analysis.score.value > 0 ? 10000 : -10000;
  }

  return analysis.score.value;
}

function createBatchExplanation(analysis: EngineAnalysisResult, severity: ReviewSeverity): string {
  const scoreText = analysis.evaluation ? `评分 ${analysis.evaluation}` : "暂无评分";
  const bestMoveText = analysis.bestMove ? `最佳着法 ${analysis.bestMove}` : "暂无最佳着法";

  if (severity === "good") {
    return `Pikafish批量复盘：${scoreText}，${bestMoveText}，未发现明显问题。`;
  }

  return `Pikafish批量复盘：${scoreText}，${bestMoveText}，建议重点复核该步。`;
}

function lastReview(reviews: ReviewRecord[]): ReviewRecord | null {
  return reviews.length > 0 ? reviews[reviews.length - 1] : null;
}
