import type { GameStorage } from "../game/GameRepository";
import { MemoryGameStorage } from "../game/GameRepository";
import type { OpeningRecord } from "./OpeningBook";

const STORAGE_KEY = "jxy-xiangqi-openings";

export class OpeningRepository {
  constructor(private readonly storage: GameStorage = getDefaultStorage()) {}

  saveOpening(opening: OpeningRecord): OpeningRecord {
    const openings = this.listOpenings();
    const nextOpenings = [opening, ...openings.filter((item) => item.id !== opening.id)];
    this.writeOpenings(nextOpenings);
    return opening;
  }

  listOpenings(): OpeningRecord[] {
    const raw = this.storage.getItem(STORAGE_KEY);

    if (!raw) {
      return [];
    }

    try {
      const parsed = JSON.parse(raw) as OpeningRecord[];
      return parsed.sort((a, b) => Number(b.isFavorite) - Number(a.isFavorite) || b.usageCount - a.usageCount);
    } catch {
      return [];
    }
  }

  searchOpening(query: string): OpeningRecord[] {
    const normalizedQuery = normalizeQuery(query);

    if (!normalizedQuery) {
      return this.listOpenings();
    }

    return this.listOpenings().filter((opening) => {
      const haystack = [
        opening.name,
        opening.moves.join(" "),
        opening.tags.join(" "),
        opening.fen
      ]
        .join(" ")
        .toLocaleLowerCase();

      return haystack.includes(normalizedQuery);
    });
  }

  deleteOpening(id: string): void {
    this.writeOpenings(this.listOpenings().filter((opening) => opening.id !== id));
  }

  favoriteOpening(id: string, isFavorite = true): OpeningRecord | null {
    const openings = this.listOpenings();
    const opening = openings.find((item) => item.id === id);

    if (!opening) {
      return null;
    }

    const updatedOpening = { ...opening, isFavorite };
    this.writeOpenings(openings.map((item) => (item.id === id ? updatedOpening : item)));

    return updatedOpening;
  }

  private writeOpenings(openings: OpeningRecord[]): void {
    this.storage.setItem(STORAGE_KEY, JSON.stringify(openings));
  }
}

function getDefaultStorage(): GameStorage {
  if (typeof localStorage !== "undefined") {
    return localStorage;
  }

  return new MemoryGameStorage();
}

function normalizeQuery(query: string): string {
  return query.trim().toLocaleLowerCase();
}
