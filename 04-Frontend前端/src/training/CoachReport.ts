import type { MistakeRecord } from "./MistakeLibrary";
import { mistakeTypeLabel } from "./MistakeLibrary";
import type { TrainingProgressSummary } from "./TrainingProgress";
import type { TrainingTask } from "./TrainingTask";

export interface CoachReport {
  strengthTrend: "rising" | "stable" | "needs-focus";
  trendText: string;
  advantages: string[];
  weaknesses: string[];
  recommendations: string[];
  generatedAt: string;
}

export function generateCoachReport(
  tasks: TrainingTask[],
  mistakes: MistakeRecord[],
  progress: TrainingProgressSummary
): CoachReport {
  const advantages = buildAdvantages(tasks, mistakes, progress);
  const weaknesses = buildWeaknesses(mistakes, progress);

  return {
    strengthTrend: strengthTrend(progress),
    trendText: strengthTrendText(progress),
    advantages,
    weaknesses,
    recommendations: buildRecommendations(mistakes, progress),
    generatedAt: new Date().toISOString()
  };
}

function strengthTrend(progress: TrainingProgressSummary): CoachReport["strengthTrend"] {
  if (progress.trainingCount >= 8 && progress.accuracy >= 70 && progress.mistakeDownTrend >= 35) {
    return "rising";
  }

  if (progress.trainingCount >= 3 && progress.accuracy >= 50) {
    return "stable";
  }

  return "needs-focus";
}

function strengthTrendText(progress: TrainingProgressSummary): string {
  if (progress.trainingCount === 0) {
    return "尚未形成训练样本，建议先从复盘错着生成专项题。";
  }

  if (progress.accuracy >= 70) {
    return `当前训练正确率 ${formatRate(progress.accuracy)}，棋力趋势向上。`;
  }

  if (progress.accuracy >= 50) {
    return `当前训练正确率 ${formatRate(progress.accuracy)}，整体稳定但仍需强化关键错着。`;
  }

  return `当前训练正确率 ${formatRate(progress.accuracy)}，建议降低难度并重复训练严重失误。`;
}

function buildAdvantages(tasks: TrainingTask[], mistakes: MistakeRecord[], progress: TrainingProgressSummary): string[] {
  const advantages: string[] = [];
  const completedOpeningTasks = tasks.filter((task) => task.type === "opening" && task.completedAt && task.correctCount > 0).length;
  const hasFewBlunders = (mistakes.find((mistake) => mistake.type === "blunder")?.count ?? 0) <= 1;

  if (completedOpeningTasks > 0) {
    advantages.push("开局记忆已有有效训练记录。");
  }

  if (hasFewBlunders) {
    advantages.push("严重失误数量较少，基础安全性较好。");
  }

  if (progress.accuracy >= 70) {
    advantages.push("训练正确率较高，复盘吸收效果良好。");
  }

  return advantages.length > 0 ? advantages : ["优势领域样本不足，建议先完成 5 组专项训练。"];
}

function buildWeaknesses(mistakes: MistakeRecord[], progress: TrainingProgressSummary): string[] {
  const weaknesses = mistakes.slice(0, 3).map((mistake) => `${mistakeTypeLabel(mistake.type)}出现 ${mistake.count} 次，重点改进：${mistake.bestImprovements[0] ?? "优先稳固局面"}`);

  if (progress.trainingCount > 0 && progress.accuracy < 60) {
    weaknesses.push("专项训练正确率偏低，需要降低速度、重复同类局面。");
  }

  return weaknesses.length > 0 ? weaknesses : ["暂未发现稳定薄弱领域。"];
}

function buildRecommendations(mistakes: MistakeRecord[], progress: TrainingProgressSummary): string[] {
  const recommendations = mistakes.slice(0, 3).map((mistake) => `每天训练 ${mistakeTypeLabel(mistake.type)} 类型 5 题，优先掌握 ${mistake.bestImprovements[0] ?? "最佳改进方案"}。`);

  if (progress.trainingCount < 10) {
    recommendations.push("累计至少 10 次训练后再评估棋力趋势。");
  }

  if (progress.mistakeDownTrend < 30) {
    recommendations.push("从复盘报告中筛选 Blunder/Mistake，做隐藏答案重选训练。");
  }

  return recommendations;
}

function formatRate(value: number): string {
  return `${value.toFixed(value % 1 === 0 ? 0 : 1)}%`;
}
