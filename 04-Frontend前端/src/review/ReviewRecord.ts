import type { Color } from "../engine/XiangQiEngineAdapter";
import type { GameAnalysisCategory, GameRecord, GameReviewAnalysis } from "../game/GameRecord";

export type ReviewSeverity = "best" | "excellent" | "good" | "inaccuracy" | "mistake" | "blunder";

export interface ReviewRecord {
  id: string;
  gameId: string;
  moveNumber: number;
  fen: string;
  userMove: string;
  bestMove: string;
  evaluationBefore: number;
  evaluationAfter: number;
  explanation: string;
  severity: ReviewSeverity;
  category: GameAnalysisCategory;
  mover: Color;
  depth: number | null;
  principalVariation: string[];
  principalVariationNotation: string[];
  bestMoveNotation: string;
  thinkingTimeMs: number;
  moveTimeMs: number;
}

export interface ReviewAnalysisSummary {
  totalMoves: number;
  best: number;
  excellent: number;
  good: number;
  inaccuracy: number;
  mistake: number;
  blunder: number;
  critical?: number;
  issueCount: number;
  averageLoss: number;
  startEvaluation: number;
  finalEvaluation: number;
  biggestSwing: number;
  engineName: string;
  depth: number | null;
  createdAt: string;
}

export interface ReviewSession {
  id: string;
  game: GameRecord;
  reviews: ReviewRecord[];
  analysisSummary: ReviewAnalysisSummary;
  createdAt: string;
  updatedAt: string;
}

export interface CreateReviewRecordInput {
  gameId: string;
  moveNumber: number;
  fen: string;
  userMove: string;
  bestMove: string;
  evaluationBefore: number;
  evaluationAfter: number;
  explanation: string;
  severity: ReviewSeverity;
  category?: GameAnalysisCategory;
  mover?: Color;
  depth?: number | null;
  principalVariation?: string[];
  principalVariationNotation?: string[];
  bestMoveNotation?: string;
  thinkingTimeMs?: number;
  moveTimeMs?: number;
}

export function createReviewRecord(input: CreateReviewRecordInput): ReviewRecord {
  return {
    id: `review-${input.gameId}-${input.moveNumber}`,
    ...input,
    category: input.category ?? severityToCategory(input.severity),
    mover: input.mover ?? (input.moveNumber % 2 === 1 ? "red" : "black"),
    depth: input.depth ?? null,
    principalVariation: input.principalVariation ?? [],
    principalVariationNotation: input.principalVariationNotation ?? [],
    bestMoveNotation: input.bestMoveNotation ?? input.bestMove,
    thinkingTimeMs: input.thinkingTimeMs ?? 0,
    moveTimeMs: input.moveTimeMs ?? 0
  };
}

export function createReviewSession(
  game: GameRecord,
  reviews: ReviewRecord[],
  summaryInput: Partial<Pick<ReviewAnalysisSummary, "engineName" | "depth" | "createdAt">> = {}
): ReviewSession {
  const now = new Date().toISOString();

  return {
    id: `review-session-${game.id}`,
    game,
    reviews: sortReviewsByMove(reviews),
    analysisSummary: createReviewAnalysisSummary(reviews, summaryInput),
    createdAt: summaryInput.createdAt ?? now,
    updatedAt: now
  };
}

export function createReviewAnalysisSummary(
  reviews: ReviewRecord[],
  summaryInput: Partial<Pick<ReviewAnalysisSummary, "engineName" | "depth" | "createdAt">> = {}
): ReviewAnalysisSummary {
  const counts = createEmptySeverityCounts();
  const sortedReviews = sortReviewsByMove(reviews);
  let totalLoss = 0;
  let biggestSwing = 0;

  for (const review of sortedReviews) {
    counts[getReviewCategory(review)] += 1;
    const delta = review.evaluationAfter - review.evaluationBefore;
    const category = getReviewCategory(review);
    const moverDelta = review.mover === "red" ? delta : -delta;
    const loss = category === "best" || category === "excellent" || category === "good" ? 0 : Math.max(0, -moverDelta);
    totalLoss += loss;
    biggestSwing = Math.max(biggestSwing, Math.abs(delta));
  }

  const startEvaluation = sortedReviews[0]?.evaluationBefore ?? 0;
  const finalEvaluation = sortedReviews[sortedReviews.length - 1]?.evaluationAfter ?? startEvaluation;

  return {
    totalMoves: sortedReviews.length,
    ...counts,
    issueCount: counts.inaccuracy + counts.mistake + counts.blunder + counts.critical,
    averageLoss: sortedReviews.length > 0 ? Math.round(totalLoss / sortedReviews.length) : 0,
    startEvaluation,
    finalEvaluation,
    biggestSwing,
    engineName: summaryInput.engineName ?? "Pikafish",
    depth: summaryInput.depth ?? null,
    createdAt: summaryInput.createdAt ?? new Date().toISOString()
  };
}

export function classifyReviewSeverity(deltaFromMoverPerspective: number): ReviewSeverity {
  const category = classifyReviewCategory(deltaFromMoverPerspective);
  return category === "critical" ? "blunder" : category;
}

export function classifyReviewCategory(
  deltaFromMoverPerspective: number,
  isEngineBestMove = false
): GameAnalysisCategory {
  if (isEngineBestMove) {
    return "best";
  }

  if (deltaFromMoverPerspective >= 120) {
    return "best";
  }

  if (deltaFromMoverPerspective >= 35) {
    return "excellent";
  }

  if (deltaFromMoverPerspective >= -40) {
    return "good";
  }

  if (deltaFromMoverPerspective >= -140) {
    return "inaccuracy";
  }

  if (deltaFromMoverPerspective >= -300) {
    return "mistake";
  }

  if (deltaFromMoverPerspective >= -500) {
    return "blunder";
  }

  return "critical";
}

export function isReviewIssue(severity: ReviewSeverity): boolean {
  return severity === "inaccuracy" || severity === "mistake" || severity === "blunder";
}

export function isProfessionalReviewIssue(review: Pick<ReviewRecord, "severity" | "category">): boolean {
  const category = getReviewCategory(review);
  return category === "inaccuracy" || category === "mistake" || category === "blunder" || category === "critical";
}

export function getReviewCategory(review: Pick<ReviewRecord, "severity" | "category">): GameAnalysisCategory {
  return review.category ?? severityToCategory(review.severity);
}

export function reviewSeverityFromCategory(category: GameAnalysisCategory): ReviewSeverity {
  return category === "critical" ? "blunder" : category;
}

export function reviewsToGameAnalysis(reviews: ReviewRecord[]): GameReviewAnalysis[] {
  return sortReviewsByMove(reviews).map((review) => ({
    moveNumber: review.moveNumber,
    move: review.userMove,
    bestMove: review.bestMove,
    bestMoveNotation: review.bestMoveNotation,
    scoreBefore: review.evaluationBefore,
    scoreAfter: review.evaluationAfter,
    scoreChange: review.evaluationAfter - review.evaluationBefore,
    depth: review.depth,
    pv: [...review.principalVariation],
    pvNotation: [...review.principalVariationNotation],
    category: getReviewCategory(review),
    thinkingTimeMs: review.thinkingTimeMs,
    moveTimeMs: review.moveTimeMs
  }));
}

export function sortReviewsByMove(reviews: ReviewRecord[]): ReviewRecord[] {
  return [...reviews].sort((a, b) => a.moveNumber - b.moveNumber);
}

function createEmptySeverityCounts(): Record<GameAnalysisCategory, number> {
  return {
    best: 0,
    excellent: 0,
    good: 0,
    inaccuracy: 0,
    mistake: 0,
    blunder: 0,
    critical: 0
  };
}

function severityToCategory(severity: ReviewSeverity): GameAnalysisCategory {
  return severity;
}
