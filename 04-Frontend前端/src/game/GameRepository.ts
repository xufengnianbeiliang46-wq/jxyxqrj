import type { GameRecord, GameReviewAnalysis } from "./GameRecord";

export interface GameStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

const STORAGE_KEY = "jxy-xiangqi-games";

export class GameRepository {
  constructor(private readonly storage: GameStorage = getDefaultStorage()) {}

  saveGame(game: GameRecord): GameRecord {
    const games = this.listGames();
    const nextGames = [game, ...games.filter((item) => item.id !== game.id)];
    this.writeGames(nextGames);
    return game;
  }

  loadGame(id: string): GameRecord | null {
    return this.listGames().find((game) => game.id === id) ?? null;
  }

  listGames(): GameRecord[] {
    const raw = this.storage.getItem(STORAGE_KEY);

    if (!raw) {
      return [];
    }

    try {
      const parsed = JSON.parse(raw) as GameRecord[];
      return parsed.map(normalizeGameRecord).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    } catch {
      return [];
    }
  }

  deleteGame(id: string): void {
    this.writeGames(this.listGames().filter((game) => game.id !== id));
  }

  saveGameAnalysis(id: string, analysis: GameReviewAnalysis[]): GameRecord | null {
    const games = this.listGames();
    const game = games.find((item) => item.id === id);

    if (!game) {
      return null;
    }

    const updatedGame: GameRecord = {
      ...game,
      analysis: [...analysis]
    };
    this.writeGames([updatedGame, ...games.filter((item) => item.id !== id)]);
    return updatedGame;
  }

  private writeGames(games: GameRecord[]): void {
    this.storage.setItem(STORAGE_KEY, JSON.stringify(games));
  }
}

function normalizeGameRecord(game: GameRecord): GameRecord {
  return {
    ...game,
    startedAt: game.startedAt ?? game.createdAt,
    moveAnalyses: game.moveAnalyses ?? [],
    analysis: game.analysis ?? []
  };
}

export class MemoryGameStorage implements GameStorage {
  private readonly values = new Map<string, string>();

  getItem(key: string): string | null {
    return this.values.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.values.set(key, value);
  }

  removeItem(key: string): void {
    this.values.delete(key);
  }
}

function getDefaultStorage(): GameStorage {
  if (typeof localStorage !== "undefined") {
    return localStorage;
  }

  return new MemoryGameStorage();
}
