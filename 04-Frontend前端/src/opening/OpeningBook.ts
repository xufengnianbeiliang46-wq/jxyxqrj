export interface OpeningRecord {
  id: string;
  name: string;
  moves: string[];
  fen: string;
  tags: string[];
  usageCount: number;
  winRate: number;
  createdAt: string;
  isFavorite: boolean;
}

export interface CreateOpeningRecordInput {
  name: string;
  moves: string[];
  fen: string;
  tags?: string[];
  usageCount?: number;
  winRate?: number;
  createdAt?: string;
  isFavorite?: boolean;
}

export function createOpeningRecord(input: CreateOpeningRecordInput): OpeningRecord {
  return {
    id: createOpeningId(input.moves, input.fen),
    name: input.name,
    moves: input.moves,
    fen: input.fen,
    tags: input.tags ?? [],
    usageCount: input.usageCount ?? 0,
    winRate: input.winRate ?? 0,
    createdAt: input.createdAt ?? new Date().toISOString(),
    isFavorite: input.isFavorite ?? false
  };
}

export function createOpeningId(moves: string[], fen: string): string {
  const source = moves.length > 0 ? moves.join("|") : fen;
  let hash = 0;

  for (let index = 0; index < source.length; index += 1) {
    hash = (hash * 31 + source.charCodeAt(index)) >>> 0;
  }

  return `opening-${hash.toString(16)}`;
}
