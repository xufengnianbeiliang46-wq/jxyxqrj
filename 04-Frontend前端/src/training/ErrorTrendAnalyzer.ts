import type { MistakeRecord, MistakeType } from "./MistakeLibrary";
import type { TrainingAttempt } from "./TrainingProgress";

export interface ErrorTrendPoint {
  label: string;
  inaccuracy: number;
  mistake: number;
  blunder: number;
  total: number;
}

export interface ErrorTrendAnalysis {
  points: ErrorTrendPoint[];
  improvementSpeed: number;
  longTermWeaknesses: MistakeType[];
  summary: string;
}

export function analyzeErrorTrend(mistakes: MistakeRecord[], attempts: TrainingAttempt[]): ErrorTrendAnalysis {
  const totalErrors = mistakes.reduce((sum, mistake) => sum + mistake.count, 0);
  const correctedMistakes = attempts.filter((attempt) => attempt.type === "mistake" && attempt.isCorrect).length;
  const improvementSpeed = totalErrors === 0 ? 0 : Math.min(100, Math.round((correctedMistakes / totalErrors) * 1000) / 10);
  const longTermWeaknesses = mistakes.filter((mistake) => mistake.count >= 2).map((mistake) => mistake.type);
  const points = createTrendPoints(mistakes, attempts);

  return {
    points,
    improvementSpeed,
    longTermWeaknesses,
    summary: createTrendSummary(totalErrors, improvementSpeed, longTermWeaknesses)
  };
}

function createTrendPoints(mistakes: MistakeRecord[], attempts: TrainingAttempt[]): ErrorTrendPoint[] {
  const totals = {
    inaccuracy: mistakes.find((mistake) => mistake.type === "inaccuracy")?.count ?? 0,
    mistake: mistakes.find((mistake) => mistake.type === "mistake")?.count ?? 0,
    blunder: mistakes.find((mistake) => mistake.type === "blunder")?.count ?? 0
  };
  const corrected = attempts.filter((attempt) => attempt.type === "mistake" && attempt.isCorrect).length;
  const latestTotal = Math.max(0, totals.inaccuracy + totals.mistake + totals.blunder - corrected);

  return [
    {
      label: "初始",
      ...totals,
      total: totals.inaccuracy + totals.mistake + totals.blunder
    },
    {
      label: "当前",
      inaccuracy: Math.max(0, totals.inaccuracy - Math.floor(corrected * 0.25)),
      mistake: Math.max(0, totals.mistake - Math.floor(corrected * 0.35)),
      blunder: Math.max(0, totals.blunder - Math.ceil(corrected * 0.4)),
      total: latestTotal
    }
  ];
}

function createTrendSummary(totalErrors: number, improvementSpeed: number, longTermWeaknesses: MistakeType[]): string {
  if (totalErrors === 0) {
    return "暂无稳定错误样本，建议先完成AI复盘。";
  }

  if (improvementSpeed >= 50) {
    return "错误下降速度较快，训练吸收良好。";
  }

  if (longTermWeaknesses.length > 0) {
    return "存在长期弱点，需要持续专项训练。";
  }

  return "错误趋势稳定，建议保持每日复盘训练。";
}
