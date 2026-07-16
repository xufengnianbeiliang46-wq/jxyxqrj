import type { EngineLogEntry } from "./EngineRuntime";

const defaultStorageKey = "jxy.ai.engine.logs.v1";
const maxStoredEntries = 300;

export interface EngineLoggerStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export class EngineLogger {
  constructor(
    private readonly storage: EngineLoggerStorage = getDefaultStorage(),
    private readonly storageKey = defaultStorageKey
  ) {}

  write(entry: EngineLogEntry): EngineLogEntry {
    const nextEntries = [entry, ...this.list()].slice(0, maxStoredEntries);
    this.storage.setItem(this.storageKey, JSON.stringify(nextEntries));
    return entry;
  }

  list(): EngineLogEntry[] {
    const raw = this.storage.getItem(this.storageKey);

    if (!raw) {
      return [];
    }

    try {
      const parsed = JSON.parse(raw) as EngineLogEntry[];
      return Array.isArray(parsed) ? parsed.filter(isEngineLogEntry) : [];
    } catch {
      return [];
    }
  }

  clear(): void {
    this.storage.removeItem(this.storageKey);
  }
}

function getDefaultStorage(): EngineLoggerStorage {
  if (typeof localStorage !== "undefined") {
    return localStorage;
  }

  return new MemoryEngineLoggerStorage();
}

function isEngineLogEntry(entry: EngineLogEntry): entry is EngineLogEntry {
  return (
    typeof entry === "object" &&
    entry !== null &&
    ["send", "receive", "status", "error"].includes(entry.direction) &&
    typeof entry.message === "string" &&
    typeof entry.timestamp === "string"
  );
}

class MemoryEngineLoggerStorage implements EngineLoggerStorage {
  private readonly entries = new Map<string, string>();

  getItem(key: string): string | null {
    return this.entries.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.entries.set(key, value);
  }

  removeItem(key: string): void {
    this.entries.delete(key);
  }
}
