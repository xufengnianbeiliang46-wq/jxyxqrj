import { useEffect, useMemo, useState } from "react";
import type { TrainingStatistics, TrainingTask, TrainingTaskType } from "../training/TrainingTask";

interface TrainingCenterProps {
  tasks: TrainingTask[];
  statistics: TrainingStatistics;
  sourceCounts: {
    games: number;
    openings: number;
  };
  onGenerateTasks: () => void;
  onCompleteTask: (task: TrainingTask, isCorrect: boolean) => void;
}

export function TrainingCenter({
  tasks,
  statistics,
  sourceCounts,
  onGenerateTasks,
  onCompleteTask
}: TrainingCenterProps) {
  const [query, setQuery] = useState("");
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(tasks[0]?.id ?? null);
  const [answerVisible, setAnswerVisible] = useState(false);
  const filteredTasks = useMemo(() => filterTrainingTasks(tasks, query), [tasks, query]);
  const selectedTask = filteredTasks.find((task) => task.id === selectedTaskId) ?? filteredTasks[0] ?? null;

  useEffect(() => {
    if (!selectedTaskId && filteredTasks.length > 0) {
      setSelectedTaskId(filteredTasks[0].id);
    }
  }, [filteredTasks, selectedTaskId]);

  function startTask(task: TrainingTask): void {
    setSelectedTaskId(task.id);
    setAnswerVisible(false);
  }

  function completeSelectedTask(isCorrect: boolean): void {
    if (!selectedTask) {
      return;
    }

    onCompleteTask(selectedTask, isCorrect);
    setAnswerVisible(false);
  }

  return (
    <section className="training-center">
      <div className="training-toolbar panel">
        <div>
          <span className="eyebrow">AI Training Center</span>
          <h2>AI训练中心</h2>
          <p>从棋谱库与开局库自动生成训练任务，当前阶段用于开局记忆和复盘还原训练。</p>
        </div>
        <div className="training-toolbar-actions">
          <label>
            <span>搜索训练</span>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="按标题、类型、答案搜索"
            />
          </label>
          <button type="button" onClick={onGenerateTasks} disabled={sourceCounts.games === 0 && sourceCounts.openings === 0}>
            生成训练
          </button>
        </div>
      </div>

      <div className="training-summary-grid">
        <div className="metric-card">
          <span>训练任务</span>
          <strong>{tasks.length}</strong>
        </div>
        <div className="metric-card">
          <span>完成数量</span>
          <strong>{statistics.completedCount}</strong>
        </div>
        <div className="metric-card">
          <span>正确数量</span>
          <strong>{statistics.correctCount}</strong>
        </div>
        <div className="metric-card">
          <span>准确率</span>
          <strong>{formatAccuracy(statistics.accuracy)}</strong>
        </div>
      </div>

      <div className="training-workspace">
        <div className="training-task-list panel">
          <div className="training-task-head">
            <span>类型</span>
            <span>训练任务</span>
            <span>难度</span>
            <span>状态</span>
            <span>操作</span>
          </div>

          {filteredTasks.length === 0 ? (
            <div className="library-empty">暂无训练任务。请先保存棋谱或生成开局库，再点击生成训练。</div>
          ) : (
            filteredTasks.map((task) => (
              <div
                key={task.id}
                className={`training-task-row ${selectedTask?.id === task.id ? "active" : ""}`}
                role="button"
                tabIndex={0}
                onClick={() => startTask(task)}
                onKeyDown={(event) => {
                  if (event.currentTarget === event.target && event.key === "Enter") {
                    startTask(task);
                  }
                }}
              >
                <span>{trainingTaskTypeLabel(task.type)}</span>
                <strong>{task.title}</strong>
                <span>{trainingDifficultyLabel(task.difficulty)}</span>
                <span>{task.completedAt ? "已完成" : "未完成"}</span>
                <span className="library-action-group">
                  <button type="button" onClick={(event) => {
                    event.stopPropagation();
                    startTask(task);
                  }}>
                    开始
                  </button>
                </span>
              </div>
            ))
          )}
        </div>

        <aside className="training-detail panel">
          {selectedTask ? (
            <>
              <span className="eyebrow">{trainingTaskTypeLabel(selectedTask.type)}</span>
              <h3>{selectedTask.title}</h3>
              <div className="training-detail-facts">
                <span>难度</span>
                <strong>{trainingDifficultyLabel(selectedTask.difficulty)}</strong>
                <span>当前FEN</span>
                <code title={selectedTask.fen}>{selectedTask.fen}</code>
                <span>已知走法</span>
                <strong>{selectedTask.moves.length > 0 ? selectedTask.moves.join(" ") : "初始局面"}</strong>
              </div>

              <div className="training-answer-box">
                <span>答案</span>
                <strong>{answerVisible ? selectedTask.answer : "未显示"}</strong>
                {answerVisible ? <p>{selectedTask.explanation}</p> : <p>先尝试判断，再显示答案并记录训练结果。</p>}
              </div>

              <div className="training-detail-actions">
                <button type="button" onClick={() => setAnswerVisible(true)}>
                  显示答案
                </button>
                <button type="button" onClick={() => completeSelectedTask(true)} disabled={!answerVisible}>
                  正确
                </button>
                <button type="button" onClick={() => completeSelectedTask(false)} disabled={!answerVisible}>
                  错误
                </button>
              </div>
            </>
          ) : (
            <p>选择一个训练任务后开始。</p>
          )}
        </aside>
      </div>
    </section>
  );
}

export function filterTrainingTasks(tasks: TrainingTask[], query: string): TrainingTask[] {
  const normalizedQuery = query.trim().toLocaleLowerCase();

  if (!normalizedQuery) {
    return tasks;
  }

  return tasks.filter((task) =>
    [
      task.type,
      task.title,
      task.moves.join(" "),
      task.bestMove,
      task.answer,
      task.explanation,
      task.difficulty,
      task.sourceId,
      task.fen
    ]
      .join(" ")
      .toLocaleLowerCase()
      .includes(normalizedQuery)
  );
}

export function trainingTaskTypeLabel(type: TrainingTaskType): string {
  const labels: Record<TrainingTaskType, string> = {
    opening: "开局",
    mistake: "错棋",
    review: "复盘"
  };

  return labels[type];
}

export function trainingDifficultyLabel(difficulty: TrainingTask["difficulty"]): string {
  const labels: Record<TrainingTask["difficulty"], string> = {
    easy: "基础",
    medium: "进阶",
    hard: "高阶"
  };

  return labels[difficulty];
}

export function formatAccuracy(accuracy: number): string {
  return `${accuracy.toFixed(accuracy % 1 === 0 ? 0 : 1)}%`;
}
