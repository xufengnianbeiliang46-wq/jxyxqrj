import type { GameRecord } from "../game/GameRecord";
import { moveRecordToNotation } from "../game/MoveNotation";
import type { OpeningRecord } from "../opening/OpeningBook";
import { isReviewIssue, type ReviewRecord } from "../review/ReviewRecord";
import { createTrainingTask, type TrainingDifficulty, type TrainingTask } from "./TrainingTask";

export interface TrainingGeneratorInput {
  openings: OpeningRecord[];
  games: GameRecord[];
  reviews?: ReviewRecord[];
}

export class TrainingGenerator {
  static generateTasks(input: TrainingGeneratorInput): TrainingTask[] {
    return generateTrainingTasks(input.openings, input.games, input.reviews ?? []);
  }

  static generateFromOpenings(openings: OpeningRecord[]): TrainingTask[] {
    return generateOpeningTasks(openings);
  }

  static generateFromGames(games: GameRecord[]): TrainingTask[] {
    return generateReviewTasks(games);
  }

  static generateFromReviews(reviews: ReviewRecord[]): TrainingTask[] {
    return generateMistakeTasks(reviews);
  }
}

export function generateTrainingTasks(openings: OpeningRecord[], games: GameRecord[], reviews: ReviewRecord[] = []): TrainingTask[] {
  const tasks = [...generateOpeningTasks(openings), ...generateReviewTasks(games), ...generateMistakeTasks(reviews)];
  const uniqueTasks = new Map<string, TrainingTask>();

  tasks.forEach((task) => uniqueTasks.set(task.id, task));

  return Array.from(uniqueTasks.values()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function generateMistakeTasks(reviews: ReviewRecord[]): TrainingTask[] {
  return reviews.filter((review) => isReviewIssue(review.severity)).map((review) =>
    createTrainingTask({
      type: "mistake",
      title: `错题训练：第 ${review.moveNumber} 步 ${severityTrainingLabel(review.severity)}`,
      fen: review.fen,
      moves: [`原走法：${review.userMove}`],
      bestMove: review.bestMove,
      answer: review.bestMove,
      explanation: `目标回合第 ${review.moveNumber} 步。原走法 ${review.userMove}，AI建议 ${review.bestMove}，评分差距 ${Math.abs(review.evaluationAfter - review.evaluationBefore)}。${review.explanation}`,
      difficulty: mistakeDifficulty(review),
      sourceId: review.id,
      createdAt: new Date().toISOString(),
      targetMoveNumber: review.moveNumber,
      originalMove: review.userMove,
      scoreGap: Math.abs(review.evaluationAfter - review.evaluationBefore),
      hiddenAnswer: true
    })
  );
}

export function validateTrainingMove(task: TrainingTask, userMove: string): boolean {
  return normalizeMove(userMove) === normalizeMove(task.bestMove || task.answer);
}

export function generateOpeningTasks(openings: OpeningRecord[]): TrainingTask[] {
  return openings.map((opening) =>
    createTrainingTask({
      type: "opening",
      title: `开局识别：${opening.name}`,
      fen: opening.fen,
      moves: opening.moves,
      bestMove: opening.moves[0] ?? "",
      answer: opening.name,
      explanation: `该变化来自开局库，出现 ${opening.usageCount} 次，红方得分率 ${formatRate(opening.winRate)}。核心走法：${opening.moves.join(" ")}。`,
      difficulty: openingDifficulty(opening),
      sourceId: opening.id,
      createdAt: opening.createdAt
    })
  );
}

export function generateReviewTasks(games: GameRecord[]): TrainingTask[] {
  return games.flatMap((game) => {
    if (game.moves.length === 0) {
      return [];
    }

    const targetIndex = Math.min(game.moves.length - 1, 9);
    const targetMove = game.moves[targetIndex];
    const targetNotation = moveRecordToNotation(targetMove);
    const previousMoves = game.moves.slice(0, targetIndex).map(moveRecordToNotation);

    return [
      createTrainingTask({
        type: "review",
        title: `复盘训练：${game.redPlayerName} 对 ${game.blackPlayerName} 第 ${targetIndex + 1} 步`,
        fen: targetMove.fenBefore ?? game.initialFen,
        moves: previousMoves,
        bestMove: targetNotation,
        answer: targetNotation,
        explanation: `复盘原局第 ${targetIndex + 1} 步，原谱选择 ${targetNotation}。训练目标是还原关键走法并理解局面节奏。`,
        difficulty: reviewDifficulty(targetIndex),
        sourceId: game.id,
        createdAt: game.createdAt
      })
    ];
  });
}

function openingDifficulty(opening: OpeningRecord): TrainingDifficulty {
  if (opening.moves.length <= 2 || opening.usageCount >= 5) {
    return "easy";
  }

  if (opening.moves.length <= 6) {
    return "medium";
  }

  return "hard";
}

function reviewDifficulty(moveIndex: number): TrainingDifficulty {
  if (moveIndex <= 2) {
    return "easy";
  }

  if (moveIndex <= 6) {
    return "medium";
  }

  return "hard";
}

function mistakeDifficulty(review: ReviewRecord): TrainingDifficulty {
  if (review.severity === "blunder") {
    return "hard";
  }

  if (review.severity === "mistake") {
    return "medium";
  }

  return "easy";
}

function severityTrainingLabel(severity: ReviewRecord["severity"]): string {
  const labels: Record<ReviewRecord["severity"], string> = {
    best: "最佳",
    excellent: "优秀",
    good: "正常",
    inaccuracy: "疑问手",
    mistake: "错着",
    blunder: "严重失误"
  };

  return labels[severity];
}

function normalizeMove(move: string): string {
  return move.trim().replace(/\s+/g, "");
}

function formatRate(winRate: number): string {
  return `${winRate.toFixed(winRate % 1 === 0 ? 0 : 1)}%`;
}
