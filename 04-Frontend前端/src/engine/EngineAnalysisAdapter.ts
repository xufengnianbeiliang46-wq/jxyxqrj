import type { EngineAnalysisResult } from "../ai/EngineAdapter";
import type { AnalysisState } from "./AnalysisState";
import type { BoardState } from "./XiangQiEngineAdapter";

interface EngineAnalysisOptions {
  engineStatus?: AnalysisState["engineStatus"];
  config?: {
    depth: number;
    threads: number;
    hash: number;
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

    return {
      currentPlayer: boardState.currentPlayer,
      pieceCounts,
      moveCount: boardState.history.length,
      isCheck: checkedPlayer !== null,
      checkedPlayer,
      isGameOver: boardState.gameOver,
      winner: boardState.winner,
      evaluation: aiAnalysis?.evaluation ?? null,
      bestMove: aiAnalysis?.bestMove ?? null,
      depth: aiAnalysis?.depth ?? null,
      thinkingTime: aiAnalysis ? `${(aiAnalysis.thinkingTimeMs / 1000).toFixed(2)}s` : null,
      principalVariation: aiAnalysis?.principalVariation.length
        ? [
            {
              rank: 1,
              moves: aiAnalysis.principalVariation,
              source: "pikafish"
            }
          ]
        : [],
      statusText: hasAiAnalysis ? "Pikafish分析完成" : boardState.gameOver ? "棋局已结束，等待复盘分析" : "等待AI分析",
      source: hasAiAnalysis ? "pikafish" : "pikafish-pending",
      engineStatus: options.engineStatus ?? (hasAiAnalysis ? "completed" : "idle"),
      configuredDepth: config.depth,
      engineThreads: config.threads,
      engineHash: config.hash,
      lastMovePiece: lastMove?.piece ?? null
    };
  }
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
