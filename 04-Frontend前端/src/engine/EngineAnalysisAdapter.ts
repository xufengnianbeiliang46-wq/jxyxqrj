import type { EngineAnalysisResult } from "../ai/EngineAdapter";
import { pvToChinese, uciMoveToChinese } from "../ai/PvNotation";
import type { AnalysisState } from "./AnalysisState";
import type { BoardState } from "./XiangQiEngineAdapter";

interface EngineAnalysisOptions {
  engineStatus?: AnalysisState["engineStatus"];
  config?: {
    depth: number;
    moveTimeMs?: number;
    threads: number;
    hash: number;
    multiPV?: number;
  };
}

export class EngineAnalysisAdapter {
  static fromBoardState(
    boardState: BoardState,
    aiAnalysis?: EngineAnalysisResult | null,
    options: EngineAnalysisOptions = {}
  ): AnalysisState {
    const pieceCounts = countPieces(boardState);
    const checkedPlayer = boardState.inCheck.red ? "red" : boardState.inCheck.black ? "black" : null;
    const lastMove = boardState.history.length > 0 ? boardState.history[boardState.history.length - 1] : null;
    const hasAiAnalysis = Boolean(aiAnalysis);
    const config = options.config ?? { depth: 0, threads: 0, hash: 0 };
    const engineStatus = options.engineStatus ?? (hasAiAnalysis ? "completed" : "idle");

    return {
      currentPlayer: boardState.currentPlayer,
      pieceCounts,
      moveCount: boardState.history.length,
      isCheck: checkedPlayer !== null,
      checkedPlayer,
      isGameOver: boardState.gameOver,
      winner: boardState.winner,
      evaluation: aiAnalysis?.evaluation ?? null,
      bestMove: aiAnalysis?.bestMove ? uciMoveToChinese(aiAnalysis.bestMove, boardState.fen) : null,
      depth: aiAnalysis?.depth ?? null,
      nodes: aiAnalysis?.nodes ?? null,
      nps: aiAnalysis?.nps ?? null,
      hashUsage: aiAnalysis?.hashfull ? formatHashUsage(aiAnalysis.hashfull) : null,
      thinkingTime: aiAnalysis ? `${(aiAnalysis.thinkingTimeMs / 1000).toFixed(2)}s` : null,
      principalVariation: mapPrincipalVariations(aiAnalysis, boardState.fen),
      statusText: engineStatus === "calculating" ? "Pikafish实时思考中" : hasAiAnalysis ? "Pikafish分析完成" : boardState.gameOver ? "棋局已结束，等待复盘分析" : "等待AI分析",
      source: hasAiAnalysis ? "pikafish" : "pikafish-pending",
      engineStatus,
      configuredDepth: config.depth,
      engineThreads: config.threads,
      engineHash: config.hash,
      lastMovePiece: lastMove?.piece ?? null
    };
  }
}

function mapPrincipalVariations(aiAnalysis: EngineAnalysisResult | null | undefined, fen: string): AnalysisState["principalVariation"] {
  if (!aiAnalysis) {
    return [];
  }

  if (aiAnalysis.variations.length > 0) {
    return aiAnalysis.variations.map((variation) => ({
      rank: variation.rank,
      moves: pvToChinese(variation.moves, fen),
      source: "pikafish",
      score: variation.score?.display ?? null,
      depth: variation.depth,
      nodes: variation.nodes,
      nps: variation.nps
    }));
  }

  return aiAnalysis.principalVariation.length
    ? [
        {
          rank: 1,
          moves: pvToChinese(aiAnalysis.principalVariation, fen),
          source: "pikafish",
          score: aiAnalysis.evaluation,
          depth: aiAnalysis.depth,
          nodes: aiAnalysis.nodes,
          nps: aiAnalysis.nps
        }
      ]
    : [];
}

function formatHashUsage(hashfull: number): string {
  return `${(hashfull / 10).toFixed(1)}%`;
}

function countPieces(boardState: BoardState) {
  return boardState.board.flat().reduce(
    (counts, cell) => {
      if (cell.piece) {
        counts[cell.piece.color] += 1;
      }

      return counts;
    },
    { red: 0, black: 0 }
  );
}
