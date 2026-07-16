import type { MistakeRecord } from "./MistakeLibrary";
import type { TrainingProgressSummary } from "./TrainingProgress";
import type { TrainingTask } from "./TrainingTask";

export interface PlayerRating {
  opening: number;
  middlegame: number;
  endgame: number;
  overall: number;
  label: string;
}

export function calculatePlayerRating(tasks: TrainingTask[], mistakes: MistakeRecord[], progress: TrainingProgressSummary): PlayerRating {
  const opening = clampRating(60 + completedCorrectTasks(tasks, "opening") * 6 + progress.accuracy * 0.25);
  const middlegamePenalty = mistakeCount(mistakes, "mistake") * 4 + mistakeCount(mistakes, "blunder") * 8;
  const middlegame = clampRating(68 + progress.accuracy * 0.22 + progress.mistakeDownTrend * 0.18 - middlegamePenalty);
  const endgame = clampRating(62 + completedCorrectTasks(tasks, "review") * 4 + progress.accuracy * 0.18 - mistakeCount(mistakes, "inaccuracy") * 2);
  const overall = Math.round(opening * 0.28 + middlegame * 0.46 + endgame * 0.26);

  return {
    opening,
    middlegame,
    endgame,
    overall,
    label: ratingLabel(overall)
  };
}

function completedCorrectTasks(tasks: TrainingTask[], type: TrainingTask["type"]): number {
  return tasks.filter((task) => task.type === type && task.completedAt && task.correctCount > 0).length;
}

function mistakeCount(mistakes: MistakeRecord[], type: MistakeRecord["type"]): number {
  return mistakes.find((mistake) => mistake.type === type)?.count ?? 0;
}

function clampRating(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function ratingLabel(score: number): string {
  if (score >= 85) {
    return "职业级";
  }

  if (score >= 72) {
    return "高阶";
  }

  if (score >= 60) {
    return "进阶";
  }

  return "基础";
}
