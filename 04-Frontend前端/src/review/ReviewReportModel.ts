import type { Color } from "../engine/XiangQiEngineAdapter";
import { getReviewCategory, isProfessionalReviewIssue, sortReviewsByMove, type ReviewRecord } from "./ReviewRecord";

export interface ProfessionalReviewReport {
  redScore: number;
  blackScore: number;
  overallScore: number;
  aiEvaluation: string;
  biggestMistake: ReviewRecord | null;
  bestMove: ReviewRecord | null;
  turningPoints: ReviewRecord[];
}

export function createProfessionalReviewReport(reviews: ReviewRecord[]): ProfessionalReviewReport {
  const sortedReviews = sortReviewsByMove(reviews);
  const redScore = calculateSideScore(sortedReviews, "red");
  const blackScore = calculateSideScore(sortedReviews, "black");
  const overallScore = Math.round((redScore + blackScore) / 2);
  const biggestMistake = selectBiggestMistake(sortedReviews);
  const bestMove = selectBestMove(sortedReviews);
  const turningPoints = selectTurningPoints(sortedReviews);

  return {
    redScore,
    blackScore,
    overallScore,
    aiEvaluation: createAiEvaluation(overallScore, redScore, blackScore, biggestMistake, turningPoints.length),
    biggestMistake,
    bestMove,
    turningPoints
  };
}

export function calculateMoverLoss(review: ReviewRecord): number {
  const redScoreChange = review.evaluationAfter - review.evaluationBefore;
  const moverScoreChange = review.mover === "red" ? redScoreChange : -redScoreChange;
  return Math.max(0, -moverScoreChange);
}

function calculateSideScore(reviews: ReviewRecord[], side: Color): number {
  const sideReviews = reviews.filter((review) => review.mover === side);

  if (sideReviews.length === 0) {
    return 100;
  }

  const averageLoss = sideReviews.reduce((sum, review) => sum + calculateMoverLoss(review), 0) / sideReviews.length;
  return Math.round(Math.max(0, Math.min(100, 100 - averageLoss / 4)));
}

function selectBiggestMistake(reviews: ReviewRecord[]): ReviewRecord | null {
  const selected = reviews.reduce<ReviewRecord | null>((current, review) => {
    if (!current || calculateMoverLoss(review) > calculateMoverLoss(current)) {
      return review;
    }

    return current;
  }, null);

  return selected && calculateMoverLoss(selected) > 0 ? selected : null;
}

function selectBestMove(reviews: ReviewRecord[]): ReviewRecord | null {
  const bestMoves = reviews.filter((review) => getReviewCategory(review) === "best");
  const candidates = bestMoves.length > 0 ? bestMoves : reviews;

  return candidates.reduce<ReviewRecord | null>((selected, review) => {
    if (!selected || calculateMoverLoss(review) < calculateMoverLoss(selected)) {
      return review;
    }

    return selected;
  }, null);
}

function selectTurningPoints(reviews: ReviewRecord[]): ReviewRecord[] {
  const candidates = reviews.filter((review) => {
    const category = getReviewCategory(review);
    const swing = Math.abs(review.evaluationAfter - review.evaluationBefore);
    return isProfessionalReviewIssue(review) || category === "best" || swing >= 120;
  });

  return candidates
    .sort((a, b) => Math.abs(b.evaluationAfter - b.evaluationBefore) - Math.abs(a.evaluationAfter - a.evaluationBefore))
    .slice(0, 8)
    .sort((a, b) => a.moveNumber - b.moveNumber);
}

function createAiEvaluation(
  overallScore: number,
  redScore: number,
  blackScore: number,
  biggestMistake: ReviewRecord | null,
  turningPointCount: number
): string {
  const quality = overallScore >= 90
    ? "整体行棋质量很高，双方对主要变化的把握较为准确"
    : overallScore >= 75
      ? "整体质量良好，但关键节点仍有可压缩的分差损失"
      : overallScore >= 55
        ? "局面判断存在明显波动，建议重点核对中盘转换"
        : "本局出现多次较大评分波动，需要优先复核关键失误";
  const sideText = redScore === blackScore
    ? "双方稳定性接近"
    : redScore > blackScore
      ? `红方稳定性更好（${redScore} 对 ${blackScore}）`
      : `黑方稳定性更好（${blackScore} 对 ${redScore}）`;
  const mistakeText = biggestMistake && calculateMoverLoss(biggestMistake) > 0
    ? `最大失误出现在第 ${biggestMistake.moveNumber} 步`
    : "未发现明显失误";

  return `${quality}。${sideText}，${mistakeText}，共识别 ${turningPointCount} 个关键转折点。`;
}
