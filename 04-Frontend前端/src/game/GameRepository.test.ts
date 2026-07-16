import { describe, expect, it } from "vitest";
import { XiangQiEngineAdapter } from "../engine/XiangQiEngineAdapter";
import { createGameRecord } from "./GameRecord";
import { GameRepository, MemoryGameStorage } from "./GameRepository";

describe("GameRepository", () => {
  it("saves, lists, loads, and deletes a game record", () => {
    const repository = new GameRepository(new MemoryGameStorage());
    const game = createPlayedGame();

    repository.saveGame(game);

    expect(repository.listGames()).toHaveLength(1);
    expect(repository.loadGame(game.id)?.currentFen).toBe(game.currentFen);
    expect(repository.loadGame(game.id)?.moves).toHaveLength(2);

    repository.deleteGame(game.id);

    expect(repository.listGames()).toHaveLength(0);
    expect(repository.loadGame(game.id)).toBeNull();
  });

  it("restores the saved FEN by replaying loaded move records", () => {
    const repository = new GameRepository(new MemoryGameStorage());
    const game = createPlayedGame();

    repository.saveGame(game);
    const loadedGame = repository.loadGame(game.id);

    expect(loadedGame).not.toBeNull();

    const restoredState = new XiangQiEngineAdapter().replayMoves(loadedGame!.initialFen, loadedGame!.moves);

    expect(restoredState.fen).toBe(loadedGame!.currentFen);
    expect(restoredState.history).toHaveLength(loadedGame!.moves.length);
  });
});

function createPlayedGame() {
  const engine = new XiangQiEngineAdapter();
  const initialFen = engine.getBoardState().fen;

  engine.makeMove({ x: 7, y: 7 }, { x: 4, y: 7 });
  const result = engine.makeMove({ x: 7, y: 0 }, { x: 6, y: 2 });

  return createGameRecord({
    redPlayerName: "红方",
    blackPlayerName: "黑方",
    initialFen,
    currentFen: result.state.fen,
    moves: result.state.history,
    result: "ongoing",
    note: "Vitest 本地棋谱"
  });
}
