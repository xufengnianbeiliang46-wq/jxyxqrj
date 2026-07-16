import type { GameRecord } from "../game/GameRecord";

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
}

export interface ReviewAnalysisSummary {
  totalMoves: number;
  best: number;
  excellent: number;
  good: number;
  inaccuracy: number;
  mistake: number;
  blunder: number;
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
}

export function createReviewRecord(input: CreateReviewRecordInput): ReviewRecord {
  return {
    id: `review-${input.gameId}-${input.moveNumber}`,
    ...input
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
    counts[review.severity] += 1;
    const delta = review.evaluationAfter - review.evaluationBefore;
    const loss = review.severity === "best" || review.severity === "excellent" || review.severity === "good" ? 0 : Math.abs(delta);
    totalLoss += loss;
    biggestSwing = Math.max(biggestSwing, Math.abs(delta));
  }

  const startEvaluation = sortedReviews[0]?.evaluationBefore ?? 0;
  const finalEvaluation = sortedReviews[sortedReviews.length - 1]?.evaluationAfter ?? startEvaluation;

  return {
    totalMoves: sortedReviews.length,
    ...counts,
    issueCount: counts.inaccuracy + counts.mistake + counts.blunder,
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

  return "blunder";
}

export function isReviewIssue(severity: ReviewSeverity): boolean {
  return severity === "inaccuracy" || severity === "mistake" || severity === "blunder";
}

export function sortReviewsByMove(reviews: ReviewRecord[]): ReviewRecord[] {
  return [...reviews].sort((a, b) => a.moveNumber - b.moveNumber);
}

function createEmptySeverityCounts(): Record<ReviewSeverity, number> {
  return {
    best: 0,
    excellent: 0,
    good: 0,
    inaccuracy: 0,
    mistake: 0,
    blunder: 0
  };
}
