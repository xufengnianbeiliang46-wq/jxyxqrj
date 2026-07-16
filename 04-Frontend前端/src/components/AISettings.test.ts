import { describe, expect, it } from "vitest";
import { defaultAISettings, loadAISettings, normalizeAISettings, saveAISettings } from "./AISettings";

describe("AISettings", () => {
  it("loads default Pikafish settings", () => {
    expect(defaultAISettings()).toMatchObject({
      depth: 18,
      moveTimeMs: 2500,
      threads: 4,
      hash: 512,
      multiPV: 3
    });
  });

  it("saves and loads settings from storage", () => {
    const storage = new MemoryStorage();

    saveAISettings(
      {
        ...defaultAISettings(),
        depth: 22,
        moveTimeMs: 1800,
        threads: 8,
        hash: 1024,
        multiPV: 5
      },
      storage
    );

    expect(loadAISettings(storage)).toMatchObject({
      depth: 22,
      moveTimeMs: 1800,
      threads: 8,
      hash: 1024,
      multiPV: 5
    });
  });

  it("normalizes unsafe values", () => {
    expect(
      normalizeAISettings({
        ...defaultAISettings(),
        depth: 100,
        moveTimeMs: 50,
        threads: 0,
        hash: 7,
        multiPV: 99
      })
    ).toMatchObject({
      depth: 40,
      moveTimeMs: 300,
      threads: 1,
      hash: 64,
      multiPV: 8
    });
  });
});

class MemoryStorage implements Storage {
  readonly length = 0;
  private readonly values = new Map<string, string>();

  clear(): void {
    this.values.clear();
  }

  getItem(key: string): string | null {
    return this.values.get(key) ?? null;
  }

  key(_index: number): string | null {
    return null;
  }

  removeItem(key: string): void {
    this.values.delete(key);
  }

  setItem(key: string, value: string): void {
    this.values.set(key, value);
  }
}
