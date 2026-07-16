import { useEffect, useMemo, useState } from "react";
import { ChessBoard } from "../components/ChessBoard";
import { ReviewScoreCurve } from "../components/ReviewScoreCurve";
import { ReviewTrainingPanel } from "../components/ReviewTrainingPanel";
import { XiangQiEngineAdapter, type BoardState } from "../engine/XiangQiEngineAdapter";
import { isReviewIssue, sortReviewsByMove, type ReviewRecord, type ReviewSession } from "../review/ReviewRecord";
import type { ReviewExportFormat } from "../review/ReviewExporter";
import { formatEvaluationChange, reviewSeverityLabel } from "./ReviewCenter";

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
  const selectedReview =
    sortedReviews.find((review) => review.moveNumber === selectedMoveNumber) ?? keyReviews[0] ?? sortedReviews[0] ?? null;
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
          <p>{formatResultLabel(activeSession.game.result)} · {activeSession.analysisSummary.engineName} · Depth {activeSession.analysisSummary.depth ?? "-"}</p>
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
            <Metric label="AI评分" value={`${activeSession.analysisSummary.startEvaluation} → ${activeSession.analysisSummary.finalEvaluation}`} />
            <Metric label="错误统计" value={`${activeSession.analysisSummary.issueCount}`} />
            <Metric label="最大波动" value={`${activeSession.analysisSummary.biggestSwing}`} />
          </div>

          <div className="review-report-board-row">
            <div>
              <span className="eyebrow">棋盘截图</span>
              {boardState ? (
                <ChessBoard
                  board={boardState.board}
                  currentPlayer={boardState.currentPlayer}
                  legalMoves={[]}
                  selectedPosition={null}
                  lastMove={selectedReview ? activeSession.game.moves[selectedReview.moveNumber - 1] ?? null : null}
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
                  <strong>{selectedReview.bestMove}</strong>
                  <p>{selectedReview.explanation}</p>
                  <small>{formatEvaluationChange(selectedReview)}</small>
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
          <h3>错误分析</h3>
          <div className="review-report-key-list">
            {keyReviews.map((review) => (
              <button
                key={review.id}
                type="button"
                className={`${review.severity} ${selectedReview?.id === review.id ? "active" : ""}`}
                onClick={() => setSelectedMoveNumber(review.moveNumber)}
              >
                <span>第 {review.moveNumber} 步 · {reviewSeverityLabel(review.severity)}</span>
                <strong>{review.userMove}</strong>
                <small>推荐：{review.bestMove}</small>
              </button>
            ))}
          </div>

          <ReviewTrainingPanel review={selectedReview} />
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
  const criticalReviews = sortedReviews.filter((review) => review.severity === "blunder" || review.severity === "mistake");

  if (criticalReviews.length > 0) {
    return criticalReviews;
  }

  return sortedReviews.filter((review) => isReviewIssue(review.severity)).slice(0, 8);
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
