import type { GameStorage } from "../game/GameRepository";
import { MemoryGameStorage } from "../game/GameRepository";
import { calculateTrainingStatistics, type TrainingStatistics, type TrainingTask } from "./TrainingTask";

const STORAGE_KEY = "jxy-xiangqi-training-tasks";

export class TrainingRepository {
  constructor(private readonly storage: GameStorage = getDefaultStorage()) {}

  saveTask(task: TrainingTask): TrainingTask {
    const tasks = this.listTasks();
    const nextTasks = [mergeTaskState(task, tasks.find((item) => item.id === task.id)), ...tasks.filter((item) => item.id !== task.id)];
    this.writeTasks(nextTasks);
    return nextTasks[0];
  }

  listTasks(): TrainingTask[] {
    const raw = this.storage.getItem(STORAGE_KEY);

    if (!raw) {
      return [];
    }

    try {
      const parsed = JSON.parse(raw) as TrainingTask[];
      return parsed.sort((a, b) => Number(Boolean(a.completedAt)) - Number(Boolean(b.completedAt)) || b.createdAt.localeCompare(a.createdAt));
    } catch {
      return [];
    }
  }

  searchTasks(query: string): TrainingTask[] {
    const normalizedQuery = query.trim().toLocaleLowerCase();

    if (!normalizedQuery) {
      return this.listTasks();
    }

    return this.listTasks().filter((task) => {
      const haystack = [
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
        .toLocaleLowerCase();

      return haystack.includes(normalizedQuery);
    });
  }

  completeTask(id: string, isCorrect: boolean): TrainingTask | null {
    const tasks = this.listTasks();
    const task = tasks.find((item) => item.id === id);

    if (!task) {
      return null;
    }

    const updatedTask: TrainingTask = {
      ...task,
      completedAt: new Date().toISOString(),
      attempts: task.attempts + 1,
      correctCount: task.correctCount + (isCorrect ? 1 : 0)
    };

    this.writeTasks(tasks.map((item) => (item.id === id ? updatedTask : item)));

    return updatedTask;
  }

  getStatistics(): TrainingStatistics {
    return calculateTrainingStatistics(this.listTasks());
  }

  private writeTasks(tasks: TrainingTask[]): void {
    this.storage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  }
}

function mergeTaskState(task: TrainingTask, existingTask?: TrainingTask): TrainingTask {
  if (!existingTask) {
    return task;
  }

  return {
    ...task,
    completedAt: existingTask.completedAt,
    attempts: existingTask.attempts,
    correctCount: existingTask.correctCount
  };
}

function getDefaultStorage(): GameStorage {
  if (typeof localStorage !== "undefined") {
    return localStorage;
  }

  return new MemoryGameStorage();
}
