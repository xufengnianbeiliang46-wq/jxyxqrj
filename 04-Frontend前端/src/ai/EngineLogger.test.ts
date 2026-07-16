import { describe, expect, it } from "vitest";
import { EngineLogger, type EngineLoggerStorage } from "./EngineLogger";

describe("EngineLogger", () => {
  it("writes and lists UCI logs from newest to oldest", () => {
    const storage = new MemoryStorage();
    const logger = new EngineLogger(storage);

    logger.write({ direction: "status", message: "启动日志", timestamp: "2026-07-16T00:00:00.000Z" });
    logger.write({ direction: "send", message: "uci", timestamp: "2026-07-16T00:00:01.000Z" });
    logger.write({ direction: "receive", message: "uciok", timestamp: "2026-07-16T00:00:02.000Z" });
    logger.write({ direction: "error", message: "UCI通信错误", timestamp: "2026-07-16T00:00:03.000Z" });

    expect(logger.list().map((entry) => `${entry.direction}:${entry.message}`)).toEqual([
      "error:UCI通信错误",
      "receive:uciok",
      "send:uci",
      "status:启动日志"
    ]);
  });
});

class MemoryStorage implements EngineLoggerStorage {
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
