import type { GameAnalysisCategory, GameRecord } from "../game/GameRecord";
import { moveRecordToNotation } from "../game/MoveNotation";
import {
  classifyReviewCategory,
  createReviewRecord,
  reviewSeverityFromCategory,
  type ReviewRecord
} from "../review/ReviewRecord";
import { AnalysisCache } from "./AnalysisCache";
import type { EngineAdapter, EngineAnalysisRequest, EngineAnalysisResult } from "./EngineAdapter";
import { positionsToUciMove, pvToChinese, uciMoveToChinese } from "./PvNotation";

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

    this.emit(onProgress, game, 0, reviews, null);

    if (game.moves.length === 0) {
      this.status = "completed";
      this.emit(onProgress, game, 0, reviews, null);
      return reviews;
    }

    let beforeFen = game.moves[0]?.fenBefore ?? game.initialFen;
    let beforeAnalysis: EngineAnalysisResult;

    try {
      beforeAnalysis = await this.analyzeFen(beforeFen, options);
    } catch (error) {
      return this.handleAnalysisError(error, game, 0, reviews, onProgress);
    }

    for (let index = 0; index < game.moves.length; index += 1) {
      await this.waitIfPaused();

      if (this.cancelRequested) {
        this.status = "cancelled";
        this.emit(onProgress, game, index, reviews, lastReview(reviews));
        return reviews;
      }

      const move = game.moves[index];
      const afterFen = resolveAfterFen(game, index, beforeFen);
      let afterAnalysis: EngineAnalysisResult;

      try {
        afterAnalysis = await this.analyzeFen(afterFen, options);
      } catch (error) {
        return this.handleAnalysisError(error, game, index, reviews, onProgress);
      }

      if (this.cancelRequested) {
        this.status = "cancelled";
        this.emit(onProgress, game, index, reviews, lastReview(reviews));
        return reviews;
      }

      const evaluationBefore = scoreToRedPerspective(beforeAnalysis, beforeFen) ?? 0;
      const evaluationAfter = scoreToRedPerspective(afterAnalysis, afterFen) ?? evaluationBefore;
      const evaluationDelta = evaluationAfter - evaluationBefore;
      const moverPerspectiveDelta = move.piece.color === "red" ? evaluationDelta : -evaluationDelta;
      const actualUciMove = positionsToUciMove(move.from, move.to);
      const isEngineBestMove = normalizeUciMove(beforeAnalysis.bestMove) === actualUciMove;
      const category = classifyEvaluationDelta(moverPerspectiveDelta, isEngineBestMove);
      const bestMove = beforeAnalysis.bestMove ?? "等待AI";
      const bestMoveNotation = beforeAnalysis.bestMove ? uciMoveToChinese(beforeAnalysis.bestMove, beforeFen) : bestMove;
      const principalVariation = beforeAnalysis.principalVariation;
      const review = createReviewRecord({
        gameId: game.id,
        moveNumber: index + 1,
        fen: beforeFen,
        userMove: moveRecordToNotation(move),
        bestMove,
        bestMoveNotation,
        evaluationBefore,
        evaluationAfter,
        explanation: createBatchExplanation(beforeAnalysis, category, evaluationDelta, bestMoveNotation),
        severity: reviewSeverityFromCategory(category),
        category,
        mover: move.piece.color,
        depth: beforeAnalysis.depth,
        principalVariation,
        principalVariationNotation: pvToChinese(principalVariation, beforeFen),
        thinkingTimeMs: beforeAnalysis.thinkingTimeMs,
        moveTimeMs: calculateMoveTimeMs(game, index)
      });

      reviews.push(review);
      this.emit(onProgress, game, index + 1, reviews, review);
      beforeFen = afterFen;
      beforeAnalysis = afterAnalysis;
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

  private async analyzeFen(fen: string, options: BatchAnalysisOptions): Promise<EngineAnalysisResult> {
    const abortController = new AbortController();
    this.activeAbortController = abortController;

    try {
      return await this.getOrAnalyze({
        fen,
        depth: options.depth,
        moveTimeMs: options.moveTimeMs,
        threads: options.threads,
        hash: options.hash,
        multiPV: options.multiPV,
        signal: abortController.signal
      });
    } finally {
      if (this.activeAbortController === abortController) {
        this.activeAbortController = null;
      }
    }
  }

  private handleAnalysisError(
    error: unknown,
    game: GameRecord,
    currentMove: number,
    reviews: ReviewRecord[],
    onProgress?: BatchAnalysisProgressHandler
  ): ReviewRecord[] {
    if (this.cancelRequested) {
      this.status = "cancelled";
      this.emit(onProgress, game, currentMove, reviews, lastReview(reviews));
      return reviews;
    }

    this.status = "failed";
    this.emit(onProgress, game, currentMove, reviews, lastReview(reviews));
    throw error;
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

export function classifyEvaluationDelta(delta: number, isEngineBestMove = false): GameAnalysisCategory {
  return classifyReviewCategory(delta, isEngineBestMove);
}

export function scoreToRedPerspective(analysis: EngineAnalysisResult, fen: string): number | null {
  if (!analysis.score) {
    return null;
  }

  const score = analysis.score.type === "mate"
    ? analysis.score.value > 0 ? 10000 : -10000
    : analysis.score.value;
  const sideToMove = fen.trim().split(/\s+/)[1]?.toLowerCase();

  return sideToMove === "b" || sideToMove === "black" ? -score : score;
}

function createBatchExplanation(
  analysis: EngineAnalysisResult,
  category: GameAnalysisCategory,
  scoreChange: number,
  bestMoveNotation: string
): string {
  const scoreText = analysis.evaluation ? `评分 ${analysis.evaluation}` : "暂无评分";
  const bestMoveText = analysis.bestMove ? `推荐 ${bestMoveNotation}` : "暂无最佳着法";
  const changeText = `${scoreChange > 0 ? "+" : ""}${scoreChange}`;

  if (category === "best" || category === "excellent" || category === "good") {
    return `Pikafish逐局面复盘：${scoreText}，红方视角变化 ${changeText}，${bestMoveText}，该步保持了局面质量。`;
  }

  return `Pikafish逐局面复盘：${scoreText}，红方视角变化 ${changeText}，${bestMoveText}，建议重点复核该步及其后续变化。`;
}

function resolveAfterFen(game: GameRecord, index: number, beforeFen: string): string {
  const move = game.moves[index];
  return move.fenAfter
    ?? game.moves[index + 1]?.fenBefore
    ?? (index === game.moves.length - 1 ? game.currentFen : beforeFen);
}

function normalizeUciMove(move: string | null): string {
  return move?.trim().split(/\s+/)[0]?.toLowerCase() ?? "";
}

function calculateMoveTimeMs(game: GameRecord, index: number): number {
  const currentTimestamp = game.moves[index]?.timestamp;
  const previousTimestamp = index === 0
    ? Date.parse(game.startedAt ?? game.createdAt)
    : game.moves[index - 1]?.timestamp;

  if (!Number.isFinite(currentTimestamp) || !Number.isFinite(previousTimestamp) || currentTimestamp < previousTimestamp) {
    return 0;
  }

  return Math.min(currentTimestamp - previousTimestamp, 24 * 60 * 60 * 1000);
}

function lastReview(reviews: ReviewRecord[]): ReviewRecord | null {
  return reviews.length > 0 ? reviews[reviews.length - 1] : null;
}
