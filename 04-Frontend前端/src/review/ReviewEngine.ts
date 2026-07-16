import type { EngineAdapter, EngineAnalysisResult } from "../ai/EngineAdapter";
import type { MoveRecord, Piece, PieceType } from "../engine/XiangQiEngineAdapter";
import { XiangQiEngineAdapter } from "../engine/XiangQiEngineAdapter";
import type { GameRecord } from "../game/GameRecord";
import { moveRecordToNotation } from "../game/MoveNotation";
import { classifyReviewSeverity, createReviewRecord, type ReviewRecord, type ReviewSeverity } from "./ReviewRecord";

const pieceValues: Record<PieceType, number> = {
  king: 10000,
  rook: 500,
  cannon: 350,
  knight: 300,
  bishop: 120,
  advisor: 120,
  pawn: 70
};

export class ReviewEngine {
  constructor(private readonly engineAdapter?: EngineAdapter) {}

  analyzeGame(game: GameRecord): ReviewRecord[] {
    return analyzeGameWithRules(game);
  }

  async analyzeGameWithAI(game: GameRecord, depth = 12): Promise<ReviewRecord[]> {
    const fallbackReviews = analyzeGameWithRules(game);

    if (!this.engineAdapter) {
      return fallbackReviews;
    }

    const reviews: ReviewRecord[] = [];
    let previousEvaluation = fallbackReviews[0]?.evaluationBefore ?? 0;

    for (const fallbackReview of fallbackReviews) {
      try {
        const aiAnalysis = await this.engineAdapter.analyze({
          fen: fallbackReview.fen,
          depth
        });
        const evaluationAfter = scoreToCentipawns(aiAnalysis) ?? fallbackReview.evaluationAfter;
        const moveRecord = game.moves[fallbackReview.moveNumber - 1];
        const evaluationDelta = evaluationAfter - previousEvaluation;
        const moverPerspectiveDelta = moveRecord?.piece.color === "black" ? -evaluationDelta : evaluationDelta;
        const severity = severityFromEvaluationDelta(moverPerspectiveDelta);

        reviews.push({
          ...fallbackReview,
          bestMove: aiAnalysis.bestMove ?? fallbackReview.bestMove,
          evaluationBefore: previousEvaluation,
          evaluationAfter,
          severity,
          explanation: createPikafishExplanation(fallbackReview.userMove, aiAnalysis, severity)
        });
        previousEvaluation = evaluationAfter;
      } catch {
        reviews.push(fallbackReview);
        previousEvaluation = fallbackReview.evaluationAfter;
      }
    }

    return reviews;
  }

  getEngineAdapter(): EngineAdapter | undefined {
    return this.engineAdapter;
  }
}

export function analyzeGameWithRules(game: GameRecord): ReviewRecord[] {
  let evaluation = 0;

  return game.moves.map((record, index) => {
    const evaluationBefore = evaluation;
    const userMove = moveRecordToNotation(record);
    const qualityDelta = calculateMoveQuality(record, game.moves[index + 1]);
    const signedQualityDelta = record.piece.color === "red" ? qualityDelta : -qualityDelta;
    const evaluationAfter = evaluationBefore + signedQualityDelta;
    const severity = severityFromDelta(qualityDelta);
    const bestMove = chooseBestMove(game, record, severity, userMove);

    evaluation = evaluationAfter;

    return createReviewRecord({
      gameId: game.id,
      moveNumber: index + 1,
      fen: record.fenBefore ?? game.initialFen,
      userMove,
      bestMove,
      evaluationBefore,
      evaluationAfter,
      explanation: createExplanation(record, severity, qualityDelta, userMove, bestMove),
      severity
    });
  });
}

function calculateMoveQuality(record: MoveRecord, nextRecord?: MoveRecord): number {
  const captureGain = record.captured ? pieceValue(record.captured) : 0;
  const hangingLoss = nextRecord?.captured?.id === record.piece.id ? pieceValue(record.piece) : 0;
  const developmentBonus = record.captured ? 0 : developmentScore(record);

  return captureGain + developmentBonus - hangingLoss;
}

function severityFromDelta(delta: number): ReviewSeverity {
  return classifyReviewSeverity(delta);
}

function severityFromEvaluationDelta(delta: number): ReviewSeverity {
  return classifyReviewSeverity(delta);
}

function chooseBestMove(game: GameRecord, record: MoveRecord, severity: ReviewSeverity, userMove: string): string {
  if (severity === "good") {
    return userMove;
  }

  const fen = record.fenBefore ?? game.initialFen;

  try {
    const adapter = new XiangQiEngineAdapter(fen);
    const state = adapter.getBoardState();
    const legalMoves = adapter.getLegalMoves(record.from).filter(
      (move) => move.to.x !== record.to.x || move.to.y !== record.to.y
    );

    const candidate = legalMoves[0];

    if (!candidate) {
      return "优先保子";
    }

    const captured = state.board[candidate.to.y]?.[candidate.to.x]?.piece ?? null;

    return moveRecordToNotation({
      move: candidate,
      from: candidate.from,
      to: candidate.to,
      piece: record.piece,
      captured,
      timestamp: record.timestamp,
      previousSideToMove: record.previousSideToMove,
      previousMoveNumber: record.previousMoveNumber,
      fenBefore: record.fenBefore,
      fenAfter: record.fenAfter
    });
  } catch {
    return "优先保子";
  }
}

function createExplanation(
  record: MoveRecord,
  severity: ReviewSeverity,
  qualityDelta: number,
  userMove: string,
  bestMove: string
): string {
  if (severity === "good") {
    return `${userMove} 符合当前规则模拟评估，暂未发现明显战术损失。`;
  }

  const lossText = Math.abs(qualityDelta).toFixed(0);
  const pieceText = pieceTypeText(record.piece.type);

  return `${userMove} 后 ${pieceText} 的安全性下降，规则模拟损失约 ${lossText} 分。建议参考 ${bestMove}，后续接入 Pikafish 后将替换为真实最佳走法。`;
}

function developmentScore(record: MoveRecord): number {
  if (record.piece.type === "pawn") {
    return 8;
  }

  if (record.piece.type === "advisor" || record.piece.type === "bishop") {
    return 5;
  }

  return 12;
}

function pieceValue(piece: Piece): number {
  return pieceValues[piece.type];
}

function pieceTypeText(type: PieceType): string {
  const labels: Record<PieceType, string> = {
    king: "将帅",
    advisor: "士仕",
    bishop: "象相",
    knight: "马",
    rook: "车",
    cannon: "炮",
    pawn: "兵卒"
  };

  return labels[type];
}

function scoreToCentipawns(analysis: EngineAnalysisResult): number | null {
  if (!analysis.score) {
    return null;
  }

  if (analysis.score.type === "mate") {
    return analysis.score.value > 0 ? 10000 : -10000;
  }

  return analysis.score.value;
}

function createPikafishExplanation(userMove: string, analysis: EngineAnalysisResult, severity: ReviewSeverity): string {
  const bestMoveText = analysis.bestMove ? `最佳走法为 ${analysis.bestMove}` : "暂无最佳走法";
  const scoreText = analysis.evaluation ? `评分 ${analysis.evaluation}` : "暂无评分";

  if (severity === "good") {
    return `${userMove} 经 Pikafish 分析未发现明显问题，${scoreText}，${bestMoveText}。`;
  }

  return `${userMove} 经 Pikafish 分析存在改进空间，${scoreText}，${bestMoveText}。`;
}
