import { useEffect, useMemo, useState } from "react";
import type { ReviewRecord } from "../review/ReviewRecord";

interface ReviewTrainingPanelProps {
  review: ReviewRecord | null;
}

export interface ReviewTrainingResult {
  correct: boolean;
  originalMove: string;
  bestMove: string;
  scoreGap: number;
  message: string;
}

export function ReviewTrainingPanel({ review }: ReviewTrainingPanelProps) {
  const [selectedAnswer, setSelectedAnswer] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const choices = useMemo(() => createTrainingChoices(review), [review]);
  const result = review && submitted ? evaluateReviewTrainingAnswer(review, selectedAnswer) : null;

  useEffect(() => {
    setSelectedAnswer("");
    setSubmitted(false);
  }, [review?.id]);

  if (!review) {
    return (
      <div className="review-training-panel">
        <span className="eyebrow">交互训练</span>
        <p>选择错误步骤后开始隐藏答案训练。</p>
      </div>
    );
  }

  return (
    <div className="review-training-panel">
      <span className="eyebrow">交互训练</span>
      <h3>第 {review.moveNumber} 步重新选择</h3>
      <p>先隐藏AI答案，重新判断此处应该走哪一步。</p>

      <div className="review-training-choices">
        {choices.map((choice) => (
          <button
            key={choice}
            type="button"
            className={selectedAnswer === choice ? "active" : ""}
            onClick={() => {
              setSelectedAnswer(choice);
              setSubmitted(false);
            }}
          >
            {choice}
          </button>
        ))}
      </div>

      <button type="button" className="review-training-submit" disabled={!selectedAnswer} onClick={() => setSubmitted(true)}>
        提交判断
      </button>

      {result ? (
        <div className={`review-training-result ${result.correct ? "correct" : "wrong"}`}>
          <strong>{result.message}</strong>
          <span>原走法：{result.originalMove}</span>
          <span>最佳走法：{result.bestMove}</span>
          <span>评分差距：{result.scoreGap}</span>
        </div>
      ) : (
        <div className="review-training-hidden">AI答案已隐藏</div>
      )}
    </div>
  );
}

export function evaluateReviewTrainingAnswer(review: ReviewRecord, answer: string): ReviewTrainingResult {
  const scoreGap = Math.abs(review.evaluationAfter - review.evaluationBefore);
  const correct = normalizeMove(answer) === normalizeMove(review.bestMove);

  return {
    correct,
    originalMove: review.userMove,
    bestMove: review.bestMove,
    scoreGap,
    message: correct ? "判断正确，已找到AI推荐。" : "判断有偏差，请复盘最佳着法。"
  };
}

export function createTrainingChoices(review: ReviewRecord | null): string[] {
  if (!review) {
    return [];
  }

  return uniqueMoves([review.bestMove, review.userMove, "优先稳固中路", "换子简化"]);
}

function uniqueMoves(moves: string[]): string[] {
  const seen = new Set<string>();

  return moves.filter((move) => {
    const normalized = normalizeMove(move);

    if (!normalized || seen.has(normalized)) {
      return false;
    }

    seen.add(normalized);
    return true;
  });
}

function normalizeMove(move: string): string {
  return move.trim().replace(/\s+/g, "");
}
