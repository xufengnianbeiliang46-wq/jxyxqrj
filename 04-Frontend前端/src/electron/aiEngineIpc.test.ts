import { describe, expect, it } from "vitest";
import {
  AI_ENGINE_COMMAND,
  AI_ENGINE_ERROR,
  AI_ENGINE_LOG,
  AI_ENGINE_OUTPUT,
  AI_ENGINE_QUERY_STATUS,
  AI_ENGINE_START,
  AI_ENGINE_STATUS,
  AI_ENGINE_STOP,
  registerAiEngineIpc,
  type AiEngineManagerLike,
  type IpcMainLike
} from "../../../03-Desktop客户端/src/main/aiEngineIpc";

describe("AI engine IPC", () => {
  it("registers IPC handlers and forwards engine output to renderer", async () => {
    const ipcMain = new FakeIpcMain();
    const manager = new FakeManager();
    const webContents = new FakeWebContents();

    registerAiEngineIpc(ipcMain, manager, () => [webContents], {
      getStatus: () => ({
        installed: true,
        path: "C:/engines/pikafish.exe",
        version: "Pikafish 2026",
        running: manager.started && !manager.stopped
      })
    });

    await ipcMain.invoke(AI_ENGINE_START);
    await ipcMain.invoke(AI_ENGINE_COMMAND, "uci");
    const status = await ipcMain.invoke(AI_ENGINE_QUERY_STATUS);
    await ipcMain.invoke(AI_ENGINE_STOP);
    manager.emitOutput("uciok");
    manager.emitStatus("running");
    manager.emitLog({ direction: "send", message: "uci", timestamp: "2026-07-16T00:00:00.000Z" });
    manager.emitError("UCI通信错误");

    expect(manager.started).toBe(true);
    expect(manager.commands).toEqual(["uci"]);
    expect(manager.stopped).toBe(true);
    expect(status).toMatchObject({ installed: true, version: "Pikafish 2026" });
    expect(webContents.messages).toEqual([
      [AI_ENGINE_OUTPUT, "uciok"],
      [AI_ENGINE_STATUS, "running"],
      [AI_ENGINE_LOG, { direction: "send", message: "uci", timestamp: "2026-07-16T00:00:00.000Z" }],
      [AI_ENGINE_ERROR, "UCI通信错误"]
    ]);
  });
});

class FakeIpcMain implements IpcMainLike {
  private readonly handlers = new Map<string, (event: unknown, ...args: unknown[]) => unknown>();

  handle(channel: string, listener: (event: unknown, ...args: unknown[]) => unknown): void {
    this.handlers.set(channel, listener);
  }

  async invoke(channel: string, ...args: unknown[]): Promise<unknown> {
    const handler = this.handlers.get(channel);

    if (!handler) {
      throw new Error(`Missing handler ${channel}`);
    }

    return handler({}, ...args);
  }
}

class FakeManager implements AiEngineManagerLike {
  started = false;
  stopped = false;
  readonly commands: string[] = [];
  private outputHandler: ((line: string) => void) | null = null;
  private statusHandler: ((status: "running" | "stopped") => void) | null = null;
  private logHandler: ((entry: { direction: "send" | "receive" | "status" | "error"; message: string; timestamp: string }) => void) | null = null;
  private errorHandler: ((message: string) => void) | null = null;

  async startEngine(): Promise<void> {
    this.started = true;
  }

  stopEngine(): void {
    this.stopped = true;
  }

  sendCommand(command: string): void {
    this.commands.push(command);
  }

  onOutput(handler: (line: string) => void): () => void {
    this.outputHandler = handler;
    return () => {
      this.outputHandler = null;
    };
  }

  onStatus(handler: (status: "running" | "stopped") => void): () => void {
    this.statusHandler = handler;
    return () => {
      this.statusHandler = null;
    };
  }

  onLog(handler: (entry: { direction: "send" | "receive" | "status" | "error"; message: string; timestamp: string }) => void): () => void {
    this.logHandler = handler;
    return () => {
      this.logHandler = null;
    };
  }

  onError(handler: (message: string) => void): () => void {
    this.errorHandler = handler;
    return () => {
      this.errorHandler = null;
    };
  }

  emitOutput(line: string): void {
    this.outputHandler?.(line);
  }

  emitStatus(status: "running" | "stopped"): void {
    this.statusHandler?.(status);
  }

  emitLog(entry: { direction: "send" | "receive" | "status" | "error"; message: string; timestamp: string }): void {
    this.logHandler?.(entry);
  }

  emitError(message: string): void {
    this.errorHandler?.(message);
  }
}

class FakeWebContents {
  readonly messages: unknown[][] = [];

  send(channel: string, ...args: unknown[]): void {
    this.messages.push([channel, ...args]);
  }
}
