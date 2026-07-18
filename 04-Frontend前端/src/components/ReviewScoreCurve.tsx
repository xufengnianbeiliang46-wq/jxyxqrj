import type { KeyboardEvent } from "react";
import type { GameAnalysisCategory } from "../game/GameRecord";
import { getReviewCategory, sortReviewsByMove, type ReviewRecord } from "../review/ReviewRecord";

export interface ReviewCurvePoint {
  moveNumber: number;
  evaluation: number;
  category: GameAnalysisCategory;
  x: number;
  y: number;
}

export interface ReviewCurveSegment {
  from: ReviewCurvePoint;
  to: ReviewCurvePoint;
  advantage: "red" | "black";
}

export interface ReviewCurveModel {
  points: ReviewCurvePoint[];
  segments: ReviewCurveSegment[];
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
    <div className="review-score-curve">
      <div className="review-curve-legend" aria-hidden="true">
        <span className="red">红方优势</span>
        <span className="black">黑方优势</span>
        <span className="best">最佳着</span>
        <span className="issue">错误节点</span>
      </div>
      <svg viewBox="0 0 100 44" role="img" aria-label="红黑双方AI评分曲线">
        <text x="1" y="5">红优</text>
        <text x="1" y="42">黑优</text>
        <line className="curve-baseline" x1="0" y1={model.baselineY} x2="100" y2={model.baselineY} />
        <polyline className="curve-shadow" points={model.polyline} />
        {model.segments.map((segment) => (
          <line
            key={`${segment.from.moveNumber}-${segment.to.moveNumber}`}
            className={`curve-segment ${segment.advantage}`}
            x1={segment.from.x}
            y1={segment.from.y}
            x2={segment.to.x}
            y2={segment.to.y}
          />
        ))}
        {model.points.map((point) => (
          <circle
            key={point.moveNumber}
            role="button"
            tabIndex={0}
            className={`curve-node ${point.category} ${point.moveNumber === selectedMoveNumber ? "active" : ""}`}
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
    </div>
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
      category: getReviewCategory(review),
      x,
      y
    };
  });

  return {
    points,
    segments: points.slice(1).map((point, index) => {
      const from = points[index];
      return {
        from,
        to: point,
        advantage: (from.evaluation + point.evaluation) / 2 >= 0 ? "red" : "black"
      };
    }),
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
