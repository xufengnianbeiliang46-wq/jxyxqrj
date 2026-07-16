import { useEffect, useMemo, useState } from "react";
import type { BatchAnalysisProgress, BatchAnalysisStatus } from "../ai/BatchAnalysis";
import { ChessBoard } from "../components/ChessBoard";
import { XiangQiEngineAdapter, type BoardState } from "../engine/XiangQiEngineAdapter";
import type { GameRecord } from "../game/GameRecord";
import {
  createReviewAnalysisSummary,
  isReviewIssue,
  sortReviewsByMove,
  type ReviewAnalysisSummary,
  type ReviewRecord,
  type ReviewSession,
  type ReviewSeverity
} from "../review/ReviewRecord";
import type { ReviewExportFormat } from "../review/ReviewExporter";

interface ReviewCenterProps {
  games: GameRecord[];
  reviews: ReviewRecord[];
  sessions: ReviewSession[];
  activeGameId: string | null;
  onSelectGame: (gameId: string) => void;
  onAnalyzeGame: (game: GameRecord) => void;
  onDeleteSession: (session: ReviewSession) => void;
  onExportSession: (session: ReviewSession, format: ReviewExportFormat) => void;
  batchProgress?: BatchAnalysisProgress | null;
  batchStatus?: BatchAnalysisStatus;
  onPauseBatch?: () => void;
  onResumeBatch?: () => void;
  onCancelBatch?: () => void;
}

export function ReviewCenter({
  games,
  reviews,
  sessions,
  activeGameId,
  onSelectGame,
  onAnalyzeGame,
  onDeleteSession,
  onExportSession,
  batchProgress,
  batchStatus = "idle",
  onPauseBatch,
  onResumeBatch,
  onCancelBatch
}: ReviewCenterProps) {
  const [selectedMoveNumber, setSelectedMoveNumber] = useState<number | null>(null);
  const reviewGames = useMemo(() => mergeReviewGames(games, sessions), [games, sessions]);
  const activeSession = sessions.find((session) => session.game.id === activeGameId) ?? null;
  const activeGame = reviewGames.find((game) => game.id === activeGameId) ?? activeSession?.game ?? reviewGames[0] ?? null;
  const activeReviews = useMemo(() => filterReviewsByGame(reviews, activeGame?.id ?? null), [reviews, activeGame?.id]);
  const selectedReview =
    activeReviews.find((review) => review.moveNumber === selectedMoveNumber) ??
    activeReviews.find((review) => isReviewIssue(review.severity)) ??
    activeReviews[0] ??
    null;
  const issueReviews = activeReviews.filter((review) => isReviewIssue(review.severity));
  const summary = activeSession?.analysisSummary ?? createReviewAnalysisSummary(activeReviews);
  const previewBoardState = useMemo(() => createPreviewBoardState(selectedReview, activeGame), [activeGame, selectedReview]);
  const curvePoints = createEvaluationCurvePoints(activeReviews);

  useEffect(() => {
    if (!activeGameId && activeGame) {
      onSelectGame(activeGame.id);
    }
  }, [activeGame, activeGameId, onSelectGame]);

  useEffect(() => {
    setSelectedMoveNumber(null);
  }, [activeGame?.id]);

  return (
    <section className="review-center professional-review">
      <div className="review-command-strip panel">
        <div>
          <span className="eyebrow">Professional AI Review</span>
          <h2>专业AI复盘中心</h2>
          <p>面向职业复盘流程：持久化复盘记录、六级着法评价、评分曲线、最佳着法和可导出报告。</p>
        </div>
        <div className="review-task-actions">
          <button type="button" onClick={() => activeGame && onAnalyzeGame(activeGame)} disabled={!activeGame || batchStatus === "running" || batchStatus === "paused"}>
            开始复盘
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

      <div className="review-professional-layout">
        <aside className="review-left-panel panel">
          <div className="panel-header">
            <div>
              <span className="eyebrow">棋谱列表</span>
              <h3>可复盘棋局</h3>
            </div>
          </div>

          <div className="review-game-list vertical">
            {reviewGames.length === 0 ? (
              <span>暂无棋谱</span>
            ) : (
              reviewGames.map((game) => {
                const session = sessions.find((item) => item.game.id === game.id);

                return (
                  <button
                    key={game.id}
                    type="button"
                    className={activeGame?.id === game.id ? "active" : ""}
                    onClick={() => onSelectGame(game.id)}
                  >
                    <strong>{game.redPlayerName} 对 {game.blackPlayerName}</strong>
                    <small>{game.createdAt.slice(0, 10)} · {game.moves.length} 步 · {session ? "已复盘" : "未复盘"}</small>
                  </button>
                );
              })
            )}
          </div>

          <div className="review-history-list">
            <span className="eyebrow">历史复盘</span>
            {sessions.length === 0 ? (
              <p>暂无历史复盘记录。</p>
            ) : (
              sessions.map((session) => (
                <article key={session.id} className={activeSession?.id === session.id ? "active" : ""}>
                  <button type="button" onClick={() => onSelectGame(session.game.id)}>
                    <strong>{session.game.redPlayerName} 对 {session.game.blackPlayerName}</strong>
                    <small>{session.analysisSummary.engineName} · Depth {session.analysisSummary.depth ?? "-"} · 错误 {session.analysisSummary.issueCount}</small>
                  </button>
                  <div>
                    <button type="button" onClick={() => onExportSession(session, "json")}>JSON</button>
                    <button type="button" onClick={() => onExportSession(session, "pgn")}>PGN</button>
                    <button type="button" onClick={() => onDeleteSession(session)}>删除</button>
                  </div>
                </article>
              ))
            )}
          </div>
        </aside>

        <main className="review-center-stack">
          <section className="review-board-panel panel">
            <div className="panel-header">
              <div>
                <span className="eyebrow">中盘复盘棋盘</span>
                <h3>{activeGame ? `${activeGame.redPlayerName} 对 ${activeGame.blackPlayerName}` : "暂无棋局"}</h3>
              </div>
              <span className="move-pill">{selectedReview ? `第 ${selectedReview.moveNumber} 步` : batchStatusLabel(batchStatus)}</span>
            </div>

            {batchProgress ? (
              <div className="review-progress">
                <span>{batchProgress.currentMove} / {batchProgress.totalMoves}</span>
                <div>
                  <i style={{ width: `${batchProgress.totalMoves ? (batchProgress.currentMove / batchProgress.totalMoves) * 100 : 0}%` }} />
                </div>
              </div>
            ) : null}

            {previewBoardState ? (
              <div className="review-board-preview">
                <ChessBoard
                  board={previewBoardState.board}
                  currentPlayer={previewBoardState.currentPlayer}
                  legalMoves={[]}
                  selectedPosition={null}
                  lastMove={selectedReview ? activeGame?.moves[selectedReview.moveNumber - 1] ?? null : null}
                  showCoordinates={false}
                  onPointClick={() => undefined}
                />
              </div>
            ) : (
              <div className="library-empty">选择棋谱后显示复盘棋盘。</div>
            )}
          </section>

          <section className="review-curve-panel panel">
            <div className="panel-header">
              <div>
                <span className="eyebrow">底部评价曲线</span>
                <h3>AI评分趋势</h3>
              </div>
              <strong>{summary.startEvaluation} → {summary.finalEvaluation}</strong>
            </div>

            <div className="review-evaluation-chart" aria-label="AI评分曲线">
              {curvePoints ? (
                <svg viewBox="0 0 100 44" role="img">
                  <line x1="0" y1="22" x2="100" y2="22" />
                  <polyline points={curvePoints} />
                </svg>
              ) : (
                <span>等待复盘数据</span>
              )}
            </div>

            <div className="review-timeline-strip">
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
          </section>
        </main>

        <aside className="review-right-panel panel">
          <span className="eyebrow">右侧AI分析</span>
          <h3>错误统计</h3>
          <ReviewSummaryGrid summary={summary} />

          <div className="review-detail">
            {selectedReview ? (
              <>
                <span className="eyebrow">最佳着法展示</span>
                <h3>第 {selectedReview.moveNumber} 步：{selectedReview.userMove}</h3>
                <div className="review-detail-facts">
                  <span>等级</span>
                  <strong>{reviewSeverityLabel(selectedReview.severity)}</strong>
                  <span>最佳着法</span>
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
          </div>

          <div className="review-issues">
            <span className="eyebrow">重点问题</span>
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
          </div>
        </aside>
      </div>
    </section>
  );
}

function ReviewSummaryGrid({ summary }: { summary: ReviewAnalysisSummary }) {
  return (
    <div className="review-summary-grid compact">
      <div className="metric-card">
        <span>Best</span>
        <strong>{summary.best}</strong>
      </div>
      <div className="metric-card">
        <span>Excellent</span>
        <strong>{summary.excellent}</strong>
      </div>
      <div className="metric-card">
        <span>Good</span>
        <strong>{summary.good}</strong>
      </div>
      <div className="metric-card">
        <span>错误</span>
        <strong>{summary.issueCount}</strong>
      </div>
      <div className="metric-card">
        <span>疑问</span>
        <strong>{summary.inaccuracy}</strong>
      </div>
      <div className="metric-card">
        <span>错着</span>
        <strong>{summary.mistake}</strong>
      </div>
      <div className="metric-card">
        <span>漏着</span>
        <strong>{summary.blunder}</strong>
      </div>
      <div className="metric-card">
        <span>平均损失</span>
        <strong>{summary.averageLoss}</strong>
      </div>
    </div>
  );
}

export function filterReviewsByGame(reviews: ReviewRecord[], gameId: string | null): ReviewRecord[] {
  if (!gameId) {
    return [];
  }

  return sortReviewsByMove(reviews.filter((review) => review.gameId === gameId));
}

export function mergeReviewGames(games: GameRecord[], sessions: ReviewSession[]): GameRecord[] {
  const gameById = new Map<string, GameRecord>();

  for (const game of games) {
    gameById.set(game.id, game);
  }

  for (const session of sessions) {
    if (!gameById.has(session.game.id)) {
      gameById.set(session.game.id, session.game);
    }
  }

  return [...gameById.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function reviewSeverityLabel(severity: ReviewSeverity): string {
  const labels: Record<ReviewSeverity, string> = {
    best: "最佳",
    excellent: "优秀",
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

export function createEvaluationCurvePoints(reviews: ReviewRecord[]): string | null {
  if (reviews.length === 0) {
    return null;
  }

  const values = sortReviewsByMove(reviews).map((review) => review.evaluationAfter);
  const min = Math.min(...values, 0);
  const max = Math.max(...values, 0);
  const range = Math.max(max - min, 1);

  return values
    .map((value, index) => {
      const x = values.length === 1 ? 50 : (index / (values.length - 1)) * 100;
      const y = 40 - ((value - min) / range) * 36;

      return `${roundChartNumber(x)},${roundChartNumber(y)}`;
    })
    .join(" ");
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

function createPreviewBoardState(review: ReviewRecord | null, game: GameRecord | null): BoardState | null {
  const fen = review?.fen ?? game?.currentFen ?? game?.initialFen;

  if (!fen) {
    return null;
  }

  try {
    return new XiangQiEngineAdapter(fen).getBoardState();
  } catch {
    return null;
  }
}

function roundChartNumber(value: number): string {
  return value.toFixed(2).replace(/\.?0+$/, "");
}
