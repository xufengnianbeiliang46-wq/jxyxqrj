import type { GameStorage } from "../game/GameRepository";
import { MemoryGameStorage } from "../game/GameRepository";
import type { MistakeRecord } from "./MistakeLibrary";
import type { TrainingTask } from "./TrainingTask";

const STORAGE_KEY = "jxy-xiangqi-training-progress";

export interface TrainingAttempt {
  id: string;
  taskId: string;
  sourceId: string;
  type: TrainingTask["type"];
  isCorrect: boolean;
  createdAt: string;
}

export interface TrainingProgressSummary {
  trainingCount: number;
  correctCount: number;
  accuracy: number;
  mistakeDownTrend: number;
  latestAttemptAt: string | null;
}

export class TrainingProgressRepository {
  constructor(private readonly storage: GameStorage = getDefaultStorage()) {}

  recordAttempt(task: TrainingTask, isCorrect: boolean): TrainingAttempt {
    const attempt: TrainingAttempt = {
      id: createAttemptId(task.id),
      taskId: task.id,
      sourceId: task.sourceId,
      type: task.type,
      isCorrect,
      createdAt: new Date().toISOString()
    };
    this.writeAttempts([attempt, ...this.listAttempts()]);

    return attempt;
  }

  listAttempts(): TrainingAttempt[] {
    const raw = this.storage.getItem(STORAGE_KEY);

    if (!raw) {
      return [];
    }

    try {
      const attempts = JSON.parse(raw) as TrainingAttempt[];
      return attempts.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    } catch {
      return [];
    }
  }

  getSummary(mistakes: MistakeRecord[] = []): TrainingProgressSummary {
    return calculateTrainingProgress(this.listAttempts(), mistakes);
  }

  clear(): void {
    this.storage.removeItem(STORAGE_KEY);
  }

  private writeAttempts(attempts: TrainingAttempt[]): void {
    this.storage.setItem(STORAGE_KEY, JSON.stringify(attempts));
  }
}

export function calculateTrainingProgress(attempts: TrainingAttempt[], mistakes: MistakeRecord[] = []): TrainingProgressSummary {
  const trainingCount = attempts.length;
  const correctCount = attempts.filter((attempt) => attempt.isCorrect).length;
  const latestAttemptAt = attempts.sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0]?.createdAt ?? null;

  return {
    trainingCount,
    correctCount,
    accuracy: trainingCount === 0 ? 0 : Math.round((correctCount / trainingCount) * 1000) / 10,
    mistakeDownTrend: calculateMistakeDownTrend(attempts, mistakes),
    latestAttemptAt
  };
}

export function calculateMistakeDownTrend(attempts: TrainingAttempt[], mistakes: MistakeRecord[]): number {
  const totalMistakes = mistakes.reduce((sum, mistake) => sum + mistake.count, 0);
  const correctedMistakeAttempts = attempts.filter((attempt) => attempt.type === "mistake" && attempt.isCorrect).length;

  if (totalMistakes === 0) {
    return correctedMistakeAttempts > 0 ? 100 : 0;
  }

  return Math.min(100, Math.round((correctedMistakeAttempts / totalMistakes) * 1000) / 10);
}

function createAttemptId(taskId: string): string {
  return `attempt-${taskId}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function getDefaultStorage(): GameStorage {
  if (typeof localStorage !== "undefined") {
    return localStorage;
  }

  return new MemoryGameStorage();
}
