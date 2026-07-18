import { useEffect, useMemo, useState } from "react";
import { parseUciMove } from "../ai/PvNotation";
import { ChessBoard } from "../components/ChessBoard";
import { ReviewScoreCurve } from "../components/ReviewScoreCurve";
import { XiangQiEngineAdapter, type BoardState } from "../engine/XiangQiEngineAdapter";
import {
  getReviewCategory,
  isProfessionalReviewIssue,
  sortReviewsByMove,
  type ReviewRecord,
  type ReviewSession
} from "../review/ReviewRecord";
import type { ReviewExportFormat } from "../review/ReviewExporter";
import { createProfessionalReviewReport } from "../review/ReviewReportModel";
import { formatEvaluationChange, formatMoveDuration, reviewCategoryLabel } from "./ReviewCenter";

interface ReviewReportProps {
  sessions: ReviewSession[];
  activeGameId: string | null;
  onSelectGame: (gameId: string) => void;
  onOpenReview: (gameId: string) => void;
  onExportSession: (session: ReviewSession, format: ReviewExportFormat) => void;
}

export function ReviewReport({ sessions, activeGameId, onSelectGame, onOpenReview, onExportSession }: ReviewReportProps) {
  const activeSession = sessions.find((session) => session.game.id === activeGameId) ?? sessions[0] ?? null;
  const keyReviews = useMemo(() => selectKeyReviews(activeSession?.reviews ?? []), [activeSession?.reviews]);
  const [selectedMoveNumber, setSelectedMoveNumber] = useState<number | null>(null);
  const sortedReviews = useMemo(() => sortReviewsByMove(activeSession?.reviews ?? []), [activeSession?.reviews]);
  const professionalReport = useMemo(() => createProfessionalReviewReport(sortedReviews), [sortedReviews]);
  const selectedReview =
    sortedReviews.find((review) => review.moveNumber === selectedMoveNumber)
    ?? professionalReport.turningPoints[0]
    ?? keyReviews[0]
    ?? sortedReviews[0]
    ?? null;
  const boardState = useMemo(() => createReportBoardState(selectedReview, activeSession), [activeSession, selectedReview]);

  useEffect(() => {
    if (activeSession && activeSession.game.id !== activeGameId) {
      onSelectGame(activeSession.game.id);
    }
  }, [activeGameId, activeSession, onSelectGame]);

  useEffect(() => {
    setSelectedMoveNumber(null);
  }, [activeSession?.id]);

  if (!activeSession) {
    return (
      <section className="review-report-page panel">
        <span className="eyebrow">Review Report</span>
        <h2>专业复盘报告</h2>
        <p>暂无复盘报告。请先在 AI复盘 中完成一次棋谱分析。</p>
      </section>
    );
  }

  return (
    <section className="review-report-page">
      <div className="review-report-header panel">
        <div>
          <span className="eyebrow">Review Report</span>
          <h2>{activeSession.game.redPlayerName} 对 {activeSession.game.blackPlayerName}</h2>
          <p>{formatResultLabel(activeSession.game.result)} · {activeSession.analysisSummary.engineName} · Depth {activeSession.analysisSummary.depth ?? "-"} · 七级着法评价</p>
        </div>
        <div className="review-report-actions">
          <button type="button" onClick={() => onOpenReview(activeSession.game.id)}>打开复盘中心</button>
          <button type="button" onClick={() => onExportSession(activeSession, "html")}>HTML报告</button>
          <button type="button" onClick={() => onExportSession(activeSession, "pdf")}>打印PDF</button>
        </div>
      </div>

      <div className="review-report-session-list panel">
        <span className="eyebrow">历史报告</span>
        <div>
          {sessions.map((session) => (
            <button
              key={session.id}
              type="button"
              className={session.id === activeSession.id ? "active" : ""}
              onClick={() => onSelectGame(session.game.id)}
            >
              <strong>{session.game.redPlayerName} 对 {session.game.blackPlayerName}</strong>
              <small>{session.createdAt.slice(0, 10)} · 错误 {session.analysisSummary.issueCount}</small>
            </button>
          ))}
        </div>
      </div>

      <div className="review-report-grid">
        <section className="review-report-main panel">
          <div className="review-report-meta">
            <Metric label="胜负" value={formatResultLabel(activeSession.game.result)} />
            <Metric label="红方评分" value={`${professionalReport.redScore}`} />
            <Metric label="黑方评分" value={`${professionalReport.blackScore}`} />
            <Metric label="总体评分" value={`${professionalReport.overallScore}`} />
            <Metric
              label="最大失误回合"
              value={professionalReport.biggestMistake ? `第 ${professionalReport.biggestMistake.moveNumber} 步` : "无"}
            />
            <Metric
              label="最佳回合"
              value={professionalReport.bestMove ? `第 ${professionalReport.bestMove.moveNumber} 步` : "无"}
            />
          </div>

          <div className="review-report-ai-comment">
            <span className="eyebrow">AI综合评价</span>
            <p>{professionalReport.aiEvaluation}</p>
          </div>

          <div className="review-report-board-row">
            <div>
              <span className="eyebrow">棋盘截图</span>
              {boardState ? (
                <ChessBoard
                  board={boardState.board}
                  currentPlayer={boardState.currentPlayer}
                  legalMoves={[]}
                  recommendedMove={selectedReview ? parseUciMove(selectedReview.bestMove) : null}
                  selectedPosition={null}
                  lastMove={null}
                  showCoordinates={false}
                  onPointClick={() => undefined}
                />
              ) : (
                <div className="library-empty">无法恢复该局面。</div>
              )}
            </div>
            <div className="review-report-selected">
              <span className="eyebrow">AI推荐</span>
              {selectedReview ? (
                <>
                  <h3>第 {selectedReview.moveNumber} 步：{selectedReview.userMove}</h3>
                  <strong>{selectedReview.bestMoveNotation}</strong>
                  <p>{selectedReview.explanation}</p>
                  <div className="review-report-facts">
                    <span>评价</span><b>{reviewCategoryLabel(getReviewCategory(selectedReview))}</b>
                    <span>分差</span><b>{formatEvaluationChange(selectedReview)}</b>
                    <span>深度</span><b>Depth {selectedReview.depth ?? "-"}</b>
                    <span>回合时间</span><b>{formatMoveDuration(selectedReview.moveTimeMs)}</b>
                    <span>PV</span><code>{selectedReview.principalVariationNotation.join(" ") || selectedReview.principalVariation.join(" ") || "暂无"}</code>
                  </div>
                </>
              ) : (
                <p>暂无关键节点。</p>
              )}
            </div>
          </div>

          <div className="review-report-curve">
            <span className="eyebrow">评分曲线</span>
            <ReviewScoreCurve
              reviews={sortedReviews}
              selectedMoveNumber={selectedReview?.moveNumber ?? null}
              onSelectMove={setSelectedMoveNumber}
            />
          </div>
        </section>

        <aside className="review-report-side panel">
          <span className="eyebrow">关键节点</span>
          <h3>关键转折点</h3>
          <div className="review-report-key-list">
            {professionalReport.turningPoints.length === 0 ? (
              <p>本局评分平稳，暂无需要单独标记的关键转折点。</p>
            ) : professionalReport.turningPoints.map((review) => (
              <button
                key={review.id}
                type="button"
                className={`${getReviewCategory(review)} ${selectedReview?.id === review.id ? "active" : ""}`}
                onClick={() => setSelectedMoveNumber(review.moveNumber)}
              >
                <span>第 {review.moveNumber} 步 · {reviewCategoryLabel(getReviewCategory(review))}</span>
                <strong>{review.userMove}</strong>
                <small>推荐：{review.bestMoveNotation}</small>
                <small>{formatEvaluationChange(review)} · D{review.depth ?? "-"}</small>
              </button>
            ))}
          </div>
        </aside>
      </div>
    </section>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="metric-card">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

export function selectKeyReviews(reviews: ReviewRecord[]): ReviewRecord[] {
  const sortedReviews = sortReviewsByMove(reviews);
  const criticalReviews = sortedReviews.filter((review) => {
    const category = getReviewCategory(review);
    return category === "critical" || category === "blunder" || category === "mistake";
  });

  if (criticalReviews.length > 0) {
    return criticalReviews;
  }

  return sortedReviews.filter(isProfessionalReviewIssue).slice(0, 8);
}

export function formatResultLabel(result: string): string {
  const labels: Record<string, string> = {
    ongoing: "进行中",
    "red-win": "红胜",
    "black-win": "黑胜",
    draw: "和棋"
  };

  return labels[result] ?? result;
}

function createReportBoardState(review: ReviewRecord | null, session: ReviewSession | null): BoardState | null {
  const fen = review?.fen ?? session?.game.currentFen ?? session?.game.initialFen;

  if (!fen) {
    return null;
  }

  try {
    return new XiangQiEngineAdapter(fen).getBoardState();
  } catch {
    return null;
  }
}
