import type { KeyboardEvent } from "react";
import { sortReviewsByMove, type ReviewRecord } from "../review/ReviewRecord";

export interface ReviewCurvePoint {
  moveNumber: number;
  evaluation: number;
  severity: ReviewRecord["severity"];
  x: number;
  y: number;
}

export interface ReviewCurveModel {
  points: ReviewCurvePoint[];
  polyline: string;
  baselineY: number;
  minEvaluation: number;
  maxEvaluation: number;
}

interface ReviewScoreCurveProps {
  reviews: ReviewRecord[];
  selectedMoveNumber: number | null;
  onSelectMove: (moveNumber: number) => void;
}

export function ReviewScoreCurve({ reviews, selectedMoveNumber, onSelectMove }: ReviewScoreCurveProps) {
  const model = createEvaluationCurveModel(reviews);

  if (!model) {
    return <span>等待复盘数据</span>;
  }

  function handleNodeKeyDown(event: KeyboardEvent<SVGCircleElement>, moveNumber: number) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onSelectMove(moveNumber);
    }
  }

  return (
    <svg viewBox="0 0 100 44" role="img" aria-label="AI评分曲线">
      <line x1="0" y1={model.baselineY} x2="100" y2={model.baselineY} />
      <polyline points={model.polyline} />
      {model.points.map((point) => (
        <circle
          key={point.moveNumber}
          role="button"
          tabIndex={0}
          className={`curve-node ${point.severity} ${point.moveNumber === selectedMoveNumber ? "active" : ""}`}
          cx={point.x}
          cy={point.y}
          r={point.moveNumber === selectedMoveNumber ? 2.6 : 2}
          onClick={() => onSelectMove(point.moveNumber)}
          onKeyDown={(event) => handleNodeKeyDown(event, point.moveNumber)}
        >
          <title>{`第 ${point.moveNumber} 步，评分 ${point.evaluation}`}</title>
        </circle>
      ))}
    </svg>
  );
}

export function createEvaluationCurveModel(reviews: ReviewRecord[]): ReviewCurveModel | null {
  if (reviews.length === 0) {
    return null;
  }

  const sortedReviews = sortReviewsByMove(reviews);
  const values = sortedReviews.map((review) => review.evaluationAfter);
  const minEvaluation = Math.min(...values, 0);
  const maxEvaluation = Math.max(...values, 0);
  const range = Math.max(maxEvaluation - minEvaluation, 1);
  const points = sortedReviews.map((review, index) => {
    const x = values.length === 1 ? 50 : (index / (values.length - 1)) * 100;
    const y = scoreToY(review.evaluationAfter, minEvaluation, range);

    return {
      moveNumber: review.moveNumber,
      evaluation: review.evaluationAfter,
      severity: review.severity,
      x,
      y
    };
  });

  return {
    points,
    polyline: points.map((point) => `${roundChartNumber(point.x)},${roundChartNumber(point.y)}`).join(" "),
    baselineY: scoreToY(0, minEvaluation, range),
    minEvaluation,
    maxEvaluation
  };
}

export function createEvaluationCurvePoints(reviews: ReviewRecord[]): string | null {
  return createEvaluationCurveModel(reviews)?.polyline ?? null;
}

function scoreToY(value: number, minEvaluation: number, range: number): number {
  return 40 - ((value - minEvaluation) / range) * 36;
}

function roundChartNumber(value: number): string {
  return value.toFixed(2).replace(/\.?0+$/, "");
}
