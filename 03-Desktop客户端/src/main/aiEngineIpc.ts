import { PikafishProcessManager } from "./PikafishProcessManager";

export const AI_ENGINE_START = "AI_ENGINE_START";
export const AI_ENGINE_COMMAND = "AI_ENGINE_COMMAND";
export const AI_ENGINE_STOP = "AI_ENGINE_STOP";
export const AI_ENGINE_OUTPUT = "AI_ENGINE_OUTPUT";
export const AI_ENGINE_STATUS = "AI_ENGINE_STATUS";

export interface IpcMainLike {
  handle(channel: string, listener: (event: unknown, ...args: unknown[]) => unknown): void;
}

export interface WebContentsLike {
  send(channel: string, ...args: unknown[]): void;
}

export interface AiEngineManagerLike {
  startEngine(): Promise<void>;
  stopEngine(): void;
  sendCommand(command: string): void;
  onOutput(handler: (line: string) => void): () => void;
  onStatus?(handler: (status: "running" | "stopped") => void): () => void;
}

export function registerAiEngineIpc(
  ipcMain: IpcMainLike,
  manager: AiEngineManagerLike = new PikafishProcessManager(),
  getWebContents: () => WebContentsLike[] = () => []
): void {
  ipcMain.handle(AI_ENGINE_START, async () => {
    await manager.startEngine();
    return { ok: true };
  });

  ipcMain.handle(AI_ENGINE_COMMAND, (_event, command) => {
    if (typeof command !== "string") {
      throw new Error("AI engine command must be a string");
    }

    manager.sendCommand(command);
    return { ok: true };
  });

  ipcMain.handle(AI_ENGINE_STOP, () => {
    manager.stopEngine();
    return { ok: true };
  });

  manager.onOutput((line) => {
    getWebContents().forEach((webContents) => webContents.send(AI_ENGINE_OUTPUT, line));
  });

  manager.onStatus?.((status) => {
    getWebContents().forEach((webContents) => webContents.send(AI_ENGINE_STATUS, status));
  });
}
