import type { BatchAnalysisProgress, BatchAnalysisStatus } from "../ai/BatchAnalysis";
import { useEffect, useMemo, useState } from "react";
import type { GameRecord } from "../game/GameRecord";
import type { ReviewRecord, ReviewSeverity } from "../review/ReviewRecord";

interface ReviewCenterProps {
  games: GameRecord[];
  reviews: ReviewRecord[];
  activeGameId: string | null;
  onSelectGame: (gameId: string) => void;
  onAnalyzeGame: (game: GameRecord) => void;
  batchProgress?: BatchAnalysisProgress | null;
  batchStatus?: BatchAnalysisStatus;
  onPauseBatch?: () => void;
  onResumeBatch?: () => void;
  onCancelBatch?: () => void;
}

export function ReviewCenter({
  games,
  reviews,
  activeGameId,
  onSelectGame,
  onAnalyzeGame,
  batchProgress,
  batchStatus = "idle",
  onPauseBatch,
  onResumeBatch,
  onCancelBatch
}: ReviewCenterProps) {
  const [selectedMoveNumber, setSelectedMoveNumber] = useState<number | null>(null);
  const activeGame = games.find((game) => game.id === activeGameId) ?? games[0] ?? null;
  const activeReviews = useMemo(
    () => filterReviewsByGame(reviews, activeGame?.id ?? null),
    [reviews, activeGame?.id]
  );
  const selectedReview =
    activeReviews.find((review) => review.moveNumber === selectedMoveNumber) ?? activeReviews.find((review) => review.severity !== "good") ?? activeReviews[0] ?? null;
  const issueReviews = activeReviews.filter((review) => review.severity !== "good");

  useEffect(() => {
    if (!activeGameId && activeGame) {
      onSelectGame(activeGame.id);
    }
  }, [activeGame, activeGameId, onSelectGame]);

  return (
    <section className="review-center">
      <div className="review-toolbar panel">
        <div>
          <span className="eyebrow">Professional AI Review</span>
          <h2>AI复盘中心</h2>
          <p>使用 Pikafish 对棋谱逐步评分，标记正常、错着与严重失误，并保留最佳着法和AI解释。</p>
        </div>
        <div className="review-game-list">
          {games.length === 0 ? (
            <span>暂无棋谱</span>
          ) : (
            games.map((game) => (
              <button
                key={game.id}
                type="button"
                className={activeGame?.id === game.id ? "active" : ""}
                onClick={() => onSelectGame(game.id)}
              >
                {game.redPlayerName} 对 {game.blackPlayerName}
              </button>
            ))
          )}
        </div>
      </div>

      <div className="review-summary-grid">
        <div className="metric-card">
          <span>已分析步数</span>
          <strong>{batchProgress?.currentMove ?? activeReviews.length}</strong>
        </div>
        <div className="metric-card">
          <span>错误步骤</span>
          <strong>{issueReviews.length}</strong>
        </div>
        <div className="metric-card">
          <span>严重失误</span>
          <strong>{issueReviews.filter((review) => review.severity === "blunder").length}</strong>
        </div>
        <div className="metric-card">
          <span>任务状态</span>
          <strong>{batchStatusLabel(batchStatus)}</strong>
        </div>
      </div>

      <div className="review-workspace">
        <div className="review-timeline panel">
          <div className="panel-header">
            <div>
              <span className="eyebrow">分析时间线</span>
              <h3>{activeGame ? `${activeGame.redPlayerName} 对 ${activeGame.blackPlayerName}` : "暂无棋谱"}</h3>
            </div>
            <div className="review-task-actions">
              <button type="button" onClick={() => activeGame && onAnalyzeGame(activeGame)} disabled={!activeGame || batchStatus === "running" || batchStatus === "paused"}>
                开始
              </button>
              <button type="button" onClick={onPauseBatch} disabled={batchStatus !== "running"}>
                暂停
              </button>
              <button type="button" onClick={onResumeBatch} disabled={batchStatus !== "paused"}>
                继续
              </button>
              <button type="button" onClick={onCancelBatch} disabled={batchStatus !== "running" && batchStatus !== "paused"}>
                取消
              </button>
            </div>
          </div>

          {batchProgress ? (
            <div className="review-progress">
              <span>{batchProgress.currentMove} / {batchProgress.totalMoves}</span>
              <div>
                <i style={{ width: `${batchProgress.totalMoves ? (batchProgress.currentMove / batchProgress.totalMoves) * 100 : 0}%` }} />
              </div>
            </div>
          ) : null}

          {activeReviews.length === 0 ? (
            <div className="library-empty">选择棋谱并点击开始复盘，生成评价变化、错误标记和推荐走法。</div>
          ) : (
            activeReviews.map((review) => (
              <button
                key={review.id}
                type="button"
                className={`review-step ${review.severity} ${selectedReview?.id === review.id ? "active" : ""}`}
                onClick={() => setSelectedMoveNumber(review.moveNumber)}
              >
                <span>{review.moveNumber}</span>
                <strong>{review.userMove}</strong>
                <em>{reviewSeverityLabel(review.severity)}</em>
                <small>{formatEvaluationChange(review)}</small>
              </button>
            ))
          )}
        </div>

        <aside className="review-detail panel">
          {selectedReview ? (
            <>
              <span className="eyebrow">最佳走法建议</span>
              <h3>第 {selectedReview.moveNumber} 步：{selectedReview.userMove}</h3>
              <div className="review-detail-facts">
                <span>严重度</span>
                <strong>{reviewSeverityLabel(selectedReview.severity)}</strong>
                <span>推荐走法</span>
                <strong>{selectedReview.bestMove}</strong>
                <span>AI评分</span>
                <strong>{selectedReview.evaluationAfter}</strong>
                <span>评价变化</span>
                <strong>{formatEvaluationChange(selectedReview)}</strong>
                <span>局面FEN</span>
                <code title={selectedReview.fen}>{selectedReview.fen}</code>
              </div>
              <p>{selectedReview.explanation}</p>
            </>
          ) : (
            <p>暂无复盘记录。</p>
          )}
        </aside>

        <aside className="review-issues panel">
          <span className="eyebrow">错误步骤</span>
          <h3>重点复盘</h3>
          {issueReviews.length === 0 ? (
            <p>当前复盘未发现明显问题。</p>
          ) : (
            <div className="review-issue-list">
              {issueReviews.map((review) => (
                <button key={review.id} type="button" onClick={() => setSelectedMoveNumber(review.moveNumber)}>
                  <span>第 {review.moveNumber} 步</span>
                  <strong>{review.userMove}</strong>
                  <em>{reviewSeverityLabel(review.severity)}</em>
                </button>
              ))}
            </div>
          )}
        </aside>
      </div>
    </section>
  );
}

export function filterReviewsByGame(reviews: ReviewRecord[], gameId: string | null): ReviewRecord[] {
  if (!gameId) {
    return [];
  }

  return reviews.filter((review) => review.gameId === gameId).sort((a, b) => a.moveNumber - b.moveNumber);
}

export function reviewSeverityLabel(severity: ReviewSeverity): string {
  const labels: Record<ReviewSeverity, string> = {
    good: "正常",
    inaccuracy: "疑问手",
    mistake: "错着",
    blunder: "严重失误"
  };

  return labels[severity];
}

export function formatEvaluationChange(review: ReviewRecord): string {
  const delta = review.evaluationAfter - review.evaluationBefore;
  const sign = delta > 0 ? "+" : "";

  return `${review.evaluationBefore} → ${review.evaluationAfter} (${sign}${delta})`;
}

export function batchStatusLabel(status: BatchAnalysisStatus): string {
  const labels: Record<BatchAnalysisStatus, string> = {
    idle: "等待",
    running: "分析中",
    paused: "已暂停",
    cancelled: "已取消",
    completed: "完成",
    failed: "错误"
  };

  return labels[status];
}
