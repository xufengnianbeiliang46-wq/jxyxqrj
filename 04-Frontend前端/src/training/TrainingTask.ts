export type TrainingTaskType = "opening" | "mistake" | "review";

export type TrainingDifficulty = "easy" | "medium" | "hard";

export interface TrainingTask {
  id: string;
  type: TrainingTaskType;
  title: string;
  fen: string;
  moves: string[];
  bestMove: string;
  answer: string;
  explanation: string;
  difficulty: TrainingDifficulty;
  sourceId: string;
  createdAt: string;
  completedAt: string | null;
  attempts: number;
  correctCount: number;
  targetMoveNumber?: number;
  originalMove?: string;
  scoreGap?: number;
  hiddenAnswer?: boolean;
}

export interface TrainingStatistics {
  completedCount: number;
  correctCount: number;
  accuracy: number;
}

export interface CreateTrainingTaskInput {
  type: TrainingTaskType;
  title: string;
  fen: string;
  moves: string[];
  bestMove: string;
  answer: string;
  explanation: string;
  difficulty: TrainingDifficulty;
  sourceId: string;
  createdAt?: string;
  targetMoveNumber?: number;
  originalMove?: string;
  scoreGap?: number;
  hiddenAnswer?: boolean;
}

export function createTrainingTask(input: CreateTrainingTaskInput): TrainingTask {
  return {
    id: createTrainingTaskId(input.type, input.sourceId, input.moves, input.answer),
    type: input.type,
    title: input.title,
    fen: input.fen,
    moves: input.moves,
    bestMove: input.bestMove,
    answer: input.answer,
    explanation: input.explanation,
    difficulty: input.difficulty,
    sourceId: input.sourceId,
    createdAt: input.createdAt ?? new Date().toISOString(),
    completedAt: null,
    attempts: 0,
    correctCount: 0,
    targetMoveNumber: input.targetMoveNumber,
    originalMove: input.originalMove,
    scoreGap: input.scoreGap,
    hiddenAnswer: input.hiddenAnswer
  };
}

export function calculateTrainingStatistics(tasks: TrainingTask[]): TrainingStatistics {
  const completedCount = tasks.filter((task) => task.completedAt).length;
  const correctCount = tasks.filter((task) => task.correctCount > 0).length;

  return {
    completedCount,
    correctCount,
    accuracy: completedCount === 0 ? 0 : Math.round((correctCount / completedCount) * 1000) / 10
  };
}

function createTrainingTaskId(type: TrainingTaskType, sourceId: string, moves: string[], answer: string): string {
  const source = [type, sourceId, moves.join("|"), answer].join("::");
  let hash = 0;

  for (let index = 0; index < source.length; index += 1) {
    hash = (hash * 31 + source.charCodeAt(index)) >>> 0;
  }

  return `training-${hash.toString(16)}`;
}
