export type ReviewSeverity = "good" | "inaccuracy" | "mistake" | "blunder";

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
