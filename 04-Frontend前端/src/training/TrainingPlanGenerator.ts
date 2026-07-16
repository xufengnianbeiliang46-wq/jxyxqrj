import type { CoachReport } from "./CoachReport";
import type { MistakeRecord } from "./MistakeLibrary";
import { mistakeTypeLabel } from "./MistakeLibrary";
import type { TrainingProgressSummary } from "./TrainingProgress";

export type TrainingPlanRange = 7 | 30;

export interface TrainingPlanDay {
  day: number;
  focus: string;
  tasks: string[];
  targetAccuracy: number;
}

export interface TrainingPlan {
  range: TrainingPlanRange;
  title: string;
  days: TrainingPlanDay[];
  summary: string;
}

export function generateTrainingPlan(
  range: TrainingPlanRange,
  coachReport: CoachReport,
  mistakes: MistakeRecord[],
  progress: TrainingProgressSummary
): TrainingPlan {
  const days = Array.from({ length: range }, (_, index) => createPlanDay(index + 1, coachReport, mistakes, progress));

  return {
    range,
    title: `${range}天AI职业训练计划`,
    days,
    summary: createPlanSummary(range, coachReport, progress)
  };
}

function createPlanDay(day: number, coachReport: CoachReport, mistakes: MistakeRecord[], progress: TrainingProgressSummary): TrainingPlanDay {
  const primaryMistake = mistakes[(day - 1) % Math.max(mistakes.length, 1)];
  const focus = primaryMistake ? mistakeTypeLabel(primaryMistake.type) : day % 3 === 0 ? "开局巩固" : "复盘基础";
  const targetAccuracy = Math.min(90, Math.max(55, Math.round(progress.accuracy + day * 0.8)));
  const recommendation = coachReport.recommendations[(day - 1) % Math.max(coachReport.recommendations.length, 1)] ?? "完成隐藏答案训练并复盘错因。";

  return {
    day,
    focus,
    targetAccuracy,
    tasks: [
      `${focus}专项训练 5 题`,
      "复盘错题并记录最佳改进方案",
      recommendation
    ]
  };
}

function createPlanSummary(range: TrainingPlanRange, coachReport: CoachReport, progress: TrainingProgressSummary): string {
  if (range === 7) {
    return `短周期计划：围绕 ${coachReport.strengthTrend === "needs-focus" ? "薄弱点修复" : "稳定提升"}，目标正确率 ${Math.min(90, Math.round(progress.accuracy + 6))}%。`;
  }

  return `长周期计划：建立复盘、错题、再训练闭环，目标正确率 ${Math.min(92, Math.round(progress.accuracy + 12))}%。`;
}
