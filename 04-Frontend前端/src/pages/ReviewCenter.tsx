import { useEffect, useMemo, useState } from "react";
import type { BatchAnalysisProgress, BatchAnalysisStatus } from "../ai/BatchAnalysis";
import { parseUciMove, pvToChinese } from "../ai/PvNotation";
import { ChessBoard } from "../components/ChessBoard";
import { ReviewScoreCurve, createEvaluationCurvePoints } from "../components/ReviewScoreCurve";
import { ReviewTrainingPanel } from "../components/ReviewTrainingPanel";
import { XiangQiEngineAdapter, type BoardState } from "../engine/XiangQiEngineAdapter";
import type { GameAnalysisCategory, GameRecord } from "../game/GameRecord";
import { moveRecordToNotation } from "../game/MoveNotation";
import {
  createReviewAnalysisSummary,
  getReviewCategory,
  isProfessionalReviewIssue,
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
  const [variationPly, setVariationPly] = useState(0);
  const [isVariationPlaying, setIsVariationPlaying] = useState(false);
  const reviewGames = useMemo(() => mergeReviewGames(games, sessions), [games, sessions]);
  const activeSession = sessions.find((session) => session.game.id === activeGameId) ?? null;
  const activeGame = reviewGames.find((game) => game.id === activeGameId) ?? activeSession?.game ?? reviewGames[0] ?? null;
  const activeReviews = useMemo(() => filterReviewsByGame(reviews, activeGame?.id ?? null), [reviews, activeGame?.id]);
  const defaultMoveNumber = activeReviews.find(isProfessionalReviewIssue)?.moveNumber ?? activeReviews[0]?.moveNumber ?? 0;
  const activeMoveNumber = selectedMoveNumber ?? defaultMoveNumber;
  const selectedReview = activeReviews.find((review) => review.moveNumber === activeMoveNumber) ?? null;
  const selectedMoveAnalysis = activeGame?.moveAnalyses?.find((analysis) => analysis.moveNumber === activeMoveNumber) ?? null;
  const timelineSteps = useMemo(() => createTimelineSteps(activeGame, activeReviews), [activeGame, activeReviews]);
  const issueReviews = activeReviews.filter(isProfessionalReviewIssue);
  const summary = activeSession?.analysisSummary ?? createReviewAnalysisSummary(activeReviews);
  const variationMoves = selectedReview?.principalVariation ?? [];
  const variationNotation = selectedReview?.principalVariationNotation.length
    ? selectedReview.principalVariationNotation
    : selectedReview
      ? pvToChinese(variationMoves, selectedReview.fen)
      : [];
  const previewBoardState = useMemo(
    () => selectedReview
      ? createVariationBoardState(selectedReview.fen, variationMoves, variationPly)
      : createPreviewBoardState(activeGame, activeMoveNumber),
    [activeGame, activeMoveNumber, selectedReview, variationMoves, variationPly]
  );
  const previewLastMove = selectedReview
    ? previewBoardState?.history[previewBoardState.history.length - 1] ?? null
    : activeMoveNumber > 0
      ? activeGame?.moves[activeMoveNumber - 1] ?? null
      : null;
  const recommendedMove = selectedReview && variationPly === 0 ? parseUciMove(selectedReview.bestMove) : null;
  const totalMoves = activeGame?.moves.length ?? 0;

  useEffect(() => {
    if (!activeGameId && activeGame) {
      onSelectGame(activeGame.id);
    }
  }, [activeGame, activeGameId, onSelectGame]);

  useEffect(() => {
    setSelectedMoveNumber(null);
  }, [activeGame?.id]);

  useEffect(() => {
    setVariationPly(0);
    setIsVariationPlaying(false);
  }, [activeGame?.id, activeMoveNumber]);

  useEffect(() => {
    if (!isVariationPlaying) {
      return;
    }

    if (variationPly >= variationMoves.length) {
      setIsVariationPlaying(false);
      return;
    }

    const timer = window.setTimeout(() => setVariationPly((ply) => ply + 1), 850);
    return () => window.clearTimeout(timer);
  }, [isVariationPlaying, variationMoves.length, variationPly]);

  function selectReviewMove(moveNumber: number) {
    setSelectedMoveNumber(moveNumber);
    setVariationPly(0);
    setIsVariationPlaying(false);
  }

  return (
    <section className="review-center professional-review">
      <div className="review-command-strip panel">
        <div>
          <span className="eyebrow">Professional AI Review</span>
          <h2>专业AI复盘中心</h2>
          <p>逐局面调用 Pikafish，持久化七级着法评价、红黑优势曲线、关键节点与推荐变化。</p>
        </div>
        <div className="review-task-actions">
          <button type="button" onClick={() => activeGame && onAnalyzeGame(activeGame)} disabled={!activeGame || batchStatus === "running" || batchStatus === "paused"}>
            {activeReviews.length > 0 ? "继续分析" : "开始复盘"}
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
                    <button type="button" onClick={() => onExportSession(session, "html")}>HTML</button>
                    <button type="button" onClick={() => onExportSession(session, "pdf")}>PDF</button>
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
              <span className="move-pill">{activeMoveNumber > 0 ? `第 ${activeMoveNumber} 步` : batchStatusLabel(batchStatus)}</span>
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
                  recommendedMove={recommendedMove}
                  isAiThinking={batchStatus === "running"}
                  selectedPosition={null}
                  lastMove={previewLastMove}
                  showCoordinates={false}
                  onPointClick={() => undefined}
                />
              </div>
            ) : (
              <div className="library-empty">选择棋谱后显示复盘棋盘。</div>
            )}

            {selectedReview && variationMoves.length > 0 ? (
              <div className="review-variation-controls">
                <div>
                  <span>推荐变化</span>
                  <strong>{variationPly} / {variationMoves.length}</strong>
                </div>
                <button type="button" title="回到变化起点" onClick={() => setVariationPly(0)} disabled={variationPly === 0}>|◀</button>
                <button type="button" title="后退一着" onClick={() => setVariationPly((ply) => Math.max(0, ply - 1))} disabled={variationPly === 0}>◀</button>
                <button
                  type="button"
                  title={isVariationPlaying ? "暂停变化" : "播放变化"}
                  onClick={() => setIsVariationPlaying((playing) => !playing)}
                >
                  {isVariationPlaying ? "暂停" : "播放"}
                </button>
                <button
                  type="button"
                  title="前进一着"
                  onClick={() => setVariationPly((ply) => Math.min(variationMoves.length, ply + 1))}
                  disabled={variationPly >= variationMoves.length}
                >
                  ▶
                </button>
              </div>
            ) : null}
          </section>

          <section className="review-curve-panel panel">
            <div className="panel-header">
              <div>
                <span className="eyebrow">底部评价曲线</span>
                <h3>AI评分趋势</h3>
              </div>
              <strong>{summary.startEvaluation} → {summary.finalEvaluation}</strong>
            </div>

            <div className="review-navigation">
              <button type="button" onClick={() => selectReviewMove(Math.max(0, activeMoveNumber - 1))} disabled={activeMoveNumber <= 0}>
                后退一步
              </button>
              <input
                type="range"
                min={0}
                max={totalMoves}
                value={Math.min(activeMoveNumber, totalMoves)}
                onChange={(event) => selectReviewMove(Number(event.target.value))}
                disabled={totalMoves === 0}
                aria-label="跳转任意回合"
              />
              <button type="button" onClick={() => selectReviewMove(Math.min(totalMoves, activeMoveNumber + 1))} disabled={activeMoveNumber >= totalMoves}>
                前进一步
              </button>
              <select
                value={Math.min(activeMoveNumber, totalMoves)}
                onChange={(event) => selectReviewMove(Number(event.target.value))}
                disabled={totalMoves === 0}
              >
                <option value={0}>初始局面</option>
                {Array.from({ length: totalMoves }, (_, index) => (
                  <option key={index + 1} value={index + 1}>
                    第 {index + 1} 步
                  </option>
                ))}
              </select>
            </div>

            <div className="review-evaluation-chart" aria-label="AI评分曲线">
              <ReviewScoreCurve
                reviews={activeReviews}
                selectedMoveNumber={activeMoveNumber || null}
                onSelectMove={selectReviewMove}
              />
            </div>

            <div className="review-timeline-strip">
              {timelineSteps.length === 0 ? (
                <div className="library-empty">选择棋谱并点击开始复盘，生成评价变化、错误标记和推荐走法。</div>
              ) : (
                timelineSteps.map((step) => (
                  <button
                    key={step.moveNumber}
                    type="button"
                    className={`review-step ${step.review ? getReviewCategory(step.review) : "good"} ${activeMoveNumber === step.moveNumber ? "active" : ""}`}
                    onClick={() => selectReviewMove(step.moveNumber)}
                  >
                    <span>{step.moveNumber}</span>
                    <strong>{step.notation}</strong>
                    <em>{step.review ? reviewCategoryLabel(getReviewCategory(step.review)) : step.analysis?.evaluation ?? "待评价"}</em>
                    <small>
                      {step.review
                        ? `${formatEvaluationChange(step.review)} · D${step.review.depth ?? "-"} · ${formatMoveDuration(step.review.moveTimeMs)}`
                        : step.analysis?.depth
                          ? `Depth ${step.analysis.depth}`
                          : "暂无AI评价"}
                    </small>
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
                  <strong>{reviewCategoryLabel(getReviewCategory(selectedReview))}</strong>
                  <span>原走法</span>
                  <strong>{selectedReview.userMove}</strong>
                  <span>AI推荐</span>
                  <strong>{selectedReview.bestMoveNotation}</strong>
                  <span>分差变化</span>
                  <strong>{formatEvaluationChange(selectedReview)}</strong>
                  <span>搜索深度</span>
                  <strong>Depth {selectedReview.depth ?? "-"}</strong>
                  <span>回合时间</span>
                  <strong>{formatMoveDuration(selectedReview.moveTimeMs)}</strong>
                  <span>PV变化</span>
                  <code title={variationNotation.join(" ")}>{variationNotation.join(" ") || "暂无"}</code>
                </div>
                <p>{selectedReview.explanation}</p>
                <button
                  type="button"
                  className="review-continue-analysis"
                  onClick={() => activeGame && onAnalyzeGame(activeGame)}
                  disabled={!activeGame || batchStatus === "running" || batchStatus === "paused"}
                >
                  继续分析
                </button>
              </>
            ) : selectedMoveAnalysis ? (
              <>
                <span className="eyebrow">每步AI评价</span>
                <h3>第 {selectedMoveAnalysis.moveNumber} 步：{selectedMoveAnalysis.moveNotation}</h3>
                <div className="review-detail-facts">
                  <span>AI评分</span>
                  <strong>{selectedMoveAnalysis.evaluation ?? "暂无"}</strong>
                  <span>最佳着</span>
                  <strong>{selectedMoveAnalysis.bestMove ?? "暂无"}</strong>
                  <span>Depth</span>
                  <strong>{selectedMoveAnalysis.depth ?? "暂无"}</strong>
                  <span>PV</span>
                  <code title={selectedMoveAnalysis.principalVariation.join(" ")}>{selectedMoveAnalysis.principalVariation.join(" ") || "暂无"}</code>
                </div>
                <p>该步已保存真实AI分析数据，尚未生成复盘错误等级。</p>
              </>
            ) : (
              <p>该回合暂无AI复盘评价。点击开始复盘或在分析页保存AI分析后会显示评分、最佳着和PV。</p>
            )}
          </div>

          <div className="review-issues">
            <span className="eyebrow">重点问题</span>
            {issueReviews.length === 0 ? (
              <p>当前复盘未发现明显问题。</p>
            ) : (
              <div className="review-issue-list">
                {issueReviews.map((review) => (
                  <button key={review.id} type="button" onClick={() => selectReviewMove(review.moveNumber)}>
                    <span>第 {review.moveNumber} 步</span>
                    <strong>{review.userMove}</strong>
                    <em>{reviewCategoryLabel(getReviewCategory(review))}</em>
                  </button>
                ))}
              </div>
            )}
          </div>

          <ReviewTrainingPanel review={selectedReview} />
        </aside>
      </div>
    </section>
  );
}

function ReviewSummaryGrid({ summary }: { summary: ReviewAnalysisSummary }) {
  return (
    <div className="review-summary-grid compact">
      <div className="metric-card">
        <span>最佳着</span>
        <strong>{summary.best}</strong>
      </div>
      <div className="metric-card">
        <span>优秀</span>
        <strong>{summary.excellent}</strong>
      </div>
      <div className="metric-card">
        <span>正常</span>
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
        <span>严重错误</span>
        <strong>{summary.blunder}</strong>
      </div>
      <div className="metric-card critical">
        <span>致命错误</span>
        <strong>{summary.critical ?? 0}</strong>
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

export function reviewCategoryLabel(category: GameAnalysisCategory): string {
  const labels: Record<GameAnalysisCategory, string> = {
    best: "最佳着",
    excellent: "优秀",
    good: "正常",
    inaccuracy: "疑问",
    mistake: "错误",
    blunder: "严重错误",
    critical: "致命错误"
  };

  return labels[category];
}

export function formatEvaluationChange(review: ReviewRecord): string {
  const delta = review.evaluationAfter - review.evaluationBefore;
  const sign = delta > 0 ? "+" : "";

  return `${review.evaluationBefore} → ${review.evaluationAfter} (${sign}${delta})`;
}

export function formatMoveDuration(milliseconds: number): string {
  if (!Number.isFinite(milliseconds) || milliseconds <= 0) {
    return "--";
  }

  if (milliseconds < 60_000) {
    return `${(milliseconds / 1000).toFixed(1)}s`;
  }

  const minutes = Math.floor(milliseconds / 60_000);
  const seconds = Math.floor((milliseconds % 60_000) / 1000);
  return `${minutes}m ${seconds}s`;
}

export { createEvaluationCurvePoints };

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

interface TimelineStep {
  moveNumber: number;
  notation: string;
  review: ReviewRecord | null;
  analysis: NonNullable<GameRecord["moveAnalyses"]>[number] | null;
}

function createTimelineSteps(game: GameRecord | null, reviews: ReviewRecord[]): TimelineStep[] {
  if (!game) {
    return [];
  }

  return game.moves.map((move, index) => {
    const moveNumber = index + 1;
    return {
      moveNumber,
      notation: moveRecordToNotation(move),
      review: reviews.find((review) => review.moveNumber === moveNumber) ?? null,
      analysis: game.moveAnalyses?.find((item) => item.moveNumber === moveNumber) ?? null
    };
  });
}

function createPreviewBoardState(game: GameRecord | null, moveNumber: number): BoardState | null {
  if (!game) {
    return null;
  }

  try {
    const engine = new XiangQiEngineAdapter(game.initialFen);

    if (moveNumber <= 0) {
      return engine.getBoardState();
    }

    return engine.replayMoves(game.initialFen, game.moves.slice(0, moveNumber));
  } catch {
    try {
      return new XiangQiEngineAdapter(game.currentFen).getBoardState();
    } catch {
      return null;
    }
  }
}

export function createVariationBoardState(fen: string, principalVariation: string[], ply: number): BoardState | null {
  try {
    const engine = new XiangQiEngineAdapter(fen);
    const movesToPlay = principalVariation.slice(0, Math.max(0, ply));

    for (const move of movesToPlay) {
      const parsedMove = parseUciMove(move);

      if (!parsedMove) {
        break;
      }

      const result = engine.makeMove(parsedMove.from, parsedMove.to);

      if (!result.success) {
        break;
      }
    }

    return engine.getBoardState();
  } catch {
    return null;
  }
}
