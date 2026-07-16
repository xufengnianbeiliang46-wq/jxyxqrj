import { useEffect, useMemo, useState } from "react";
import type { CoachReport } from "../training/CoachReport";
import type { ErrorTrendAnalysis } from "../training/ErrorTrendAnalyzer";
import type { MistakeRecord } from "../training/MistakeLibrary";
import { mistakeTypeLabel } from "../training/MistakeLibrary";
import type { PlayerProfile } from "../training/PlayerProfile";
import type { PlayerRating } from "../training/RatingSystem";
import type { TrainingPlan } from "../training/TrainingPlanGenerator";
import type { TrainingProgressSummary } from "../training/TrainingProgress";
import type { TrainingTask } from "../training/TrainingTask";
import { validateTrainingMove } from "../training/TrainingGenerator";
import { formatAccuracy, trainingDifficultyLabel } from "./TrainingCenter";

interface CareerTrainingCenterProps {
  tasks: TrainingTask[];
  mistakes: MistakeRecord[];
  progress: TrainingProgressSummary;
  coachReport: CoachReport;
  playerProfile: PlayerProfile;
  playerRating: PlayerRating;
  errorTrend: ErrorTrendAnalysis;
  sevenDayPlan: TrainingPlan;
  thirtyDayPlan: TrainingPlan;
  reviewCount: number;
  onGenerateMistakeTraining: () => void;
  onSubmitTraining: (task: TrainingTask, isCorrect: boolean) => void;
}

export function CareerTrainingCenter({
  tasks,
  mistakes,
  progress,
  coachReport,
  playerProfile,
  playerRating,
  errorTrend,
  sevenDayPlan,
  thirtyDayPlan,
  reviewCount,
  onGenerateMistakeTraining,
  onSubmitTraining
}: CareerTrainingCenterProps) {
  const mistakeTasks = useMemo(() => filterCareerTrainingTasks(tasks), [tasks]);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(mistakeTasks[0]?.id ?? null);
  const [planRange, setPlanRange] = useState<7 | 30>(7);
  const [userMove, setUserMove] = useState("");
  const [submittedResult, setSubmittedResult] = useState<TrainingSubmissionResult | null>(null);
  const selectedTask = mistakeTasks.find((task) => task.id === selectedTaskId) ?? mistakeTasks[0] ?? null;
  const activePlan = planRange === 7 ? sevenDayPlan : thirtyDayPlan;

  useEffect(() => {
    if (!selectedTaskId && mistakeTasks[0]) {
      setSelectedTaskId(mistakeTasks[0].id);
    }
  }, [mistakeTasks, selectedTaskId]);

  function selectTask(task: TrainingTask): void {
    setSelectedTaskId(task.id);
    setUserMove("");
    setSubmittedResult(null);
  }

  function submitMove(): void {
    if (!selectedTask) {
      return;
    }

    const isCorrect = validateTrainingMove(selectedTask, userMove);
    const result = createTrainingSubmissionResult(selectedTask, userMove, isCorrect);
    setSubmittedResult(result);
    onSubmitTraining(selectedTask, isCorrect);
  }

  return (
    <section className="career-training-center">
      <div className="career-training-header panel">
        <div>
          <span className="eyebrow">Professional Training Loop</span>
          <h2>职业训练中心</h2>
          <p>从AI复盘错误沉淀错题库，自动生成隐藏答案训练，并输出棋力趋势与训练建议。</p>
        </div>
        <button type="button" onClick={onGenerateMistakeTraining} disabled={reviewCount === 0}>
          从复盘生成专项训练
        </button>
      </div>

      <div className="career-training-metrics">
        <Metric label="总棋局" value={`${playerProfile.totalGames}`} />
        <Metric label="训练次数" value={`${playerProfile.trainingCount}`} />
        <Metric label="正确率" value={formatAccuracy(playerProfile.accuracy)} />
        <Metric label="错误趋势" value={formatAccuracy(playerProfile.errorTrend)} />
        <Metric label="AI评分" value={`${playerProfile.aiRating}`} />
      </div>

      <div className="career-profile-panel panel">
        <div>
          <span className="eyebrow">Player Profile</span>
          <h3>{playerProfile.ratingLabel}</h3>
          <p>最近复盘：{playerProfile.latestReviewAt ? playerProfile.latestReviewAt.slice(0, 10) : "暂无"}</p>
        </div>
        <div className="career-rating-grid">
          <Metric label="开局评分" value={`${playerRating.opening}`} />
          <Metric label="中局评分" value={`${playerRating.middlegame}`} />
          <Metric label="残局评分" value={`${playerRating.endgame}`} />
          <Metric label="综合评分" value={`${playerRating.overall}`} />
        </div>
        <div className="career-growth-curve" aria-label="成长曲线">
          {errorTrend.points.map((point) => (
            <span key={point.label} style={{ height: `${Math.max(8, point.total * 12)}px` }} title={`${point.label}: ${point.total}`} />
          ))}
        </div>
        <p>{errorTrend.summary}</p>
      </div>

      <div className="training-plan-panel panel">
        <div className="panel-header">
          <div>
            <span className="eyebrow">Training Plan</span>
            <h3>{activePlan.title}</h3>
          </div>
          <div className="plan-toggle">
            <button type="button" className={planRange === 7 ? "active" : ""} onClick={() => setPlanRange(7)}>7天</button>
            <button type="button" className={planRange === 30 ? "active" : ""} onClick={() => setPlanRange(30)}>30天</button>
          </div>
        </div>
        <p>{activePlan.summary}</p>
        <div className="training-plan-days">
          {activePlan.days.slice(0, planRange === 7 ? 7 : 10).map((day) => (
            <article key={day.day}>
              <strong>Day {day.day} · {day.focus}</strong>
              <span>目标正确率 {formatAccuracy(day.targetAccuracy)}</span>
              <small>{day.tasks.join(" / ")}</small>
            </article>
          ))}
        </div>
      </div>

      <div className="career-training-layout">
        <aside className="mistake-library-panel panel">
          <span className="eyebrow">Mistake Library</span>
          <h3>错题库</h3>
          {mistakes.length === 0 ? (
            <p>暂无错题库。完成AI复盘后会自动汇总疑问手、错着和严重失误。</p>
          ) : (
            <div className="mistake-library-list">
              {mistakes.map((mistake) => (
                <article key={mistake.id}>
                  <strong>{mistakeTypeLabel(mistake.type)}</strong>
                  <span>出现 {mistake.count} 次 · 来源 {mistake.sources.length} 局面</span>
                  <small>改进：{mistake.bestImprovements.slice(0, 3).join(" / ") || "优先稳固局面"}</small>
                </article>
              ))}
            </div>
          )}
        </aside>

        <main className="career-training-workbench panel">
          <div className="panel-header">
            <div>
              <span className="eyebrow">Hidden Answer Drill</span>
              <h3>隐藏答案训练</h3>
            </div>
            <span className="move-pill">{selectedTask?.targetMoveNumber ? `目标第 ${selectedTask.targetMoveNumber} 步` : "等待训练"}</span>
          </div>

          <div className="career-task-list">
            {mistakeTasks.length === 0 ? (
              <div className="library-empty">暂无专项训练题。请先完成复盘并生成错题训练。</div>
            ) : (
              mistakeTasks.map((task) => (
                <button key={task.id} type="button" className={selectedTask?.id === task.id ? "active" : ""} onClick={() => selectTask(task)}>
                  <span>{trainingDifficultyLabel(task.difficulty)} · 第 {task.targetMoveNumber ?? "-"} 步</span>
                  <strong>{task.title}</strong>
                  <small>{task.completedAt ? "已训练" : "未训练"} · 评分差距 {task.scoreGap ?? 0}</small>
                </button>
              ))
            )}
          </div>

          {selectedTask ? (
            <div className="career-training-detail">
              <div className="training-detail-facts">
                <span>当前局面</span>
                <code title={selectedTask.fen}>{selectedTask.fen}</code>
                <span>原走法</span>
                <strong>{submittedResult ? selectedTask.originalMove ?? selectedTask.moves[0] ?? "-" : "已隐藏"}</strong>
                <span>最佳走法</span>
                <strong>{submittedResult ? selectedTask.bestMove : "已隐藏"}</strong>
              </div>

              <label className="career-move-input">
                <span>输入你的改进走法</span>
                <input value={userMove} onChange={(event) => setUserMove(event.target.value)} placeholder="例如：车九平八" />
              </label>

              <button type="button" className="career-submit-button" disabled={!userMove.trim()} onClick={submitMove}>
                提交走法
              </button>

              {submittedResult ? (
                <div className={`career-training-result ${submittedResult.isCorrect ? "correct" : "wrong"}`}>
                  <strong>{submittedResult.message}</strong>
                  <span>原走法：{submittedResult.originalMove}</span>
                  <span>最佳走法：{submittedResult.bestMove}</span>
                  <span>评分差距：{submittedResult.scoreGap}</span>
                </div>
              ) : (
                <p className="career-training-hint">答案隐藏中。提交后显示原走法、最佳走法和评分差距。</p>
              )}
            </div>
          ) : null}
        </main>

        <aside className="coach-report-panel panel">
          <span className="eyebrow">Coach Report</span>
          <h3>棋力报告</h3>
          <strong>{coachReport.trendText}</strong>

          <section>
            <span>优势领域</span>
            {coachReport.advantages.map((item) => <p key={item}>{item}</p>)}
          </section>

          <section>
            <span>薄弱领域</span>
            {coachReport.weaknesses.map((item) => <p key={item}>{item}</p>)}
          </section>

          <section>
            <span>训练建议</span>
            {coachReport.recommendations.map((item) => <p key={item}>{item}</p>)}
          </section>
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

export interface TrainingSubmissionResult {
  isCorrect: boolean;
  userMove: string;
  originalMove: string;
  bestMove: string;
  scoreGap: number;
  message: string;
}

export function filterCareerTrainingTasks(tasks: TrainingTask[]): TrainingTask[] {
  return tasks.filter((task) => task.type === "mistake").sort((a, b) => Number(Boolean(a.completedAt)) - Number(Boolean(b.completedAt)) || (b.scoreGap ?? 0) - (a.scoreGap ?? 0));
}

export function createTrainingSubmissionResult(task: TrainingTask, userMove: string, isCorrect: boolean): TrainingSubmissionResult {
  return {
    isCorrect,
    userMove,
    originalMove: task.originalMove ?? task.moves[0] ?? "-",
    bestMove: task.bestMove,
    scoreGap: task.scoreGap ?? 0,
    message: isCorrect ? "走法正确，已命中AI推荐。" : "走法未命中，请复盘最佳改进方案。"
  };
}
