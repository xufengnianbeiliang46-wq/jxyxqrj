import type { EngineStatus } from "./EngineManager";
import { PikafishProcessManager } from "./PikafishProcessManager";
import type { EngineLogEntry, EngineProcessStatus } from "./PikafishProcessManager";

export const AI_ENGINE_START = "AI_ENGINE_START";
export const AI_ENGINE_COMMAND = "AI_ENGINE_COMMAND";
export const AI_ENGINE_STOP = "AI_ENGINE_STOP";
export const AI_ENGINE_QUERY_STATUS = "AI_ENGINE_QUERY_STATUS";
export const AI_ENGINE_INSTALL = "AI_ENGINE_INSTALL";
export const AI_ENGINE_UPDATE = "AI_ENGINE_UPDATE";
export const AI_ENGINE_VERIFY = "AI_ENGINE_VERIFY";
export const AI_ENGINE_OUTPUT = "AI_ENGINE_OUTPUT";
export const AI_ENGINE_STATUS = "AI_ENGINE_STATUS";
export const AI_ENGINE_LOG = "AI_ENGINE_LOG";
export const AI_ENGINE_ERROR = "AI_ENGINE_ERROR";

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
  onStatus?(handler: (status: EngineProcessStatus) => void): () => void;
  onLog?(handler: (entry: EngineLogEntry) => void): () => void;
  onError?(handler: (message: string) => void): () => void;
}

export interface AiEngineResourceManagerLike {
  getStatus(): EngineStatus;
}

export interface AiEngineInstallerLike {
  getEngineStatus(): EngineStatus;
  installEngine(sourcePath?: string): EngineStatus;
  updateEngine(sourcePath?: string): EngineStatus;
  verifyEngine?(): Promise<EngineStatus & { ok: boolean; uciOk?: boolean; readyOk?: boolean; message: string }>;
}

export function registerAiEngineIpc(
  ipcMain: IpcMainLike,
  manager: AiEngineManagerLike = new PikafishProcessManager(),
  getWebContents: () => WebContentsLike[] = () => [],
  resourceManager?: AiEngineResourceManagerLike | AiEngineInstallerLike,
  selectEngineFile: () => Promise<string | null> = async () => null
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

  ipcMain.handle(AI_ENGINE_QUERY_STATUS, () => {
    const getStatus = "getEngineStatus" in (resourceManager ?? {})
      ? () => (resourceManager as AiEngineInstallerLike).getEngineStatus()
      : () => (resourceManager as AiEngineResourceManagerLike | undefined)?.getStatus();

    return getStatus() ?? {
      installed: false,
      path: "",
      version: "unknown",
      running: false,
      installRequired: true,
      message: "未安装AI引擎",
      error: "未配置AI引擎资源管理器"
    };
  });

  ipcMain.handle(AI_ENGINE_INSTALL, async (_event, sourcePath) => {
    const installer = asInstaller(resourceManager);

    if (!installer) {
      throw new Error("AI engine installer is not configured");
    }

    const selectedPath = typeof sourcePath === "string" ? sourcePath : await selectEngineFile();
    return installer.installEngine(selectedPath ?? undefined);
  });

  ipcMain.handle(AI_ENGINE_UPDATE, async (_event, sourcePath) => {
    const installer = asInstaller(resourceManager);

    if (!installer) {
      throw new Error("AI engine installer is not configured");
    }

    const selectedPath = typeof sourcePath === "string" ? sourcePath : await selectEngineFile();
    return installer.updateEngine(selectedPath ?? undefined);
  });

  ipcMain.handle(AI_ENGINE_VERIFY, async () => {
    const installer = asInstaller(resourceManager);

    if (!installer?.verifyEngine) {
      throw new Error("AI engine verifier is not configured");
    }

    return installer.verifyEngine();
  });

  manager.onOutput((line) => {
    getWebContents().forEach((webContents) => webContents.send(AI_ENGINE_OUTPUT, line));
  });

  manager.onStatus?.((status) => {
    getWebContents().forEach((webContents) => webContents.send(AI_ENGINE_STATUS, status));
  });

  manager.onLog?.((entry) => {
    getWebContents().forEach((webContents) => webContents.send(AI_ENGINE_LOG, entry));
  });

  manager.onError?.((message) => {
    getWebContents().forEach((webContents) => webContents.send(AI_ENGINE_ERROR, message));
  });
}

function asInstaller(resourceManager?: AiEngineResourceManagerLike | AiEngineInstallerLike): AiEngineInstallerLike | null {
  return resourceManager && "installEngine" in resourceManager ? resourceManager : null;
}
