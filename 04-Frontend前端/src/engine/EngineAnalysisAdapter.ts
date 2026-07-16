import type { AnalysisState } from "./AnalysisState";
import type { BoardState } from "./XiangQiEngineAdapter";

export class EngineAnalysisAdapter {
  static fromBoardState(boardState: BoardState): AnalysisState {
    const pieceCounts = countPieces(boardState);
    const checkedPlayer = boardState.inCheck.red ? "red" : boardState.inCheck.black ? "black" : null;
    const lastMove = boardState.history.length > 0 ? boardState.history[boardState.history.length - 1] : null;

    return {
      currentPlayer: boardState.currentPlayer,
      pieceCounts,
      moveCount: boardState.history.length,
      isCheck: checkedPlayer !== null,
      checkedPlayer,
      isGameOver: boardState.gameOver,
      winner: boardState.winner,
      evaluation: null,
      bestMove: null,
      depth: null,
      thinkingTime: null,
      principalVariation: [],
      statusText: boardState.gameOver ? "棋局已结束，等待复盘分析" : "等待AI分析",
      source: "pikafish-pending",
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
