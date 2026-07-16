import { contextBridge, ipcRenderer } from "electron";
import {
  AI_ENGINE_COMMAND,
  AI_ENGINE_ERROR,
  AI_ENGINE_INSTALL,
  AI_ENGINE_LOG,
  AI_ENGINE_OUTPUT,
  AI_ENGINE_QUERY_STATUS,
  AI_ENGINE_START,
  AI_ENGINE_STATUS,
  AI_ENGINE_STOP,
  AI_ENGINE_UPDATE,
  AI_ENGINE_VERIFY
} from "./aiEngineIpc";
import type { EngineStatus } from "./EngineManager";
import type { EngineLogEntry } from "./PikafishProcessManager";

contextBridge.exposeInMainWorld("aiEngine", {
  start: () => ipcRenderer.invoke(AI_ENGINE_START),
  stop: () => ipcRenderer.invoke(AI_ENGINE_STOP),
  sendCommand: (command: string) => ipcRenderer.invoke(AI_ENGINE_COMMAND, command),
  queryStatus: () => ipcRenderer.invoke(AI_ENGINE_QUERY_STATUS) as Promise<EngineStatus>,
  installEngine: (sourcePath?: string) => ipcRenderer.invoke(AI_ENGINE_INSTALL, sourcePath) as Promise<EngineStatus>,
  updateEngine: (sourcePath?: string) => ipcRenderer.invoke(AI_ENGINE_UPDATE, sourcePath) as Promise<EngineStatus>,
  verifyEngine: () => ipcRenderer.invoke(AI_ENGINE_VERIFY) as Promise<EngineStatus>,
  onOutput: (handler: (line: string) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, line: string) => handler(line);
    ipcRenderer.on(AI_ENGINE_OUTPUT, listener);
    return () => ipcRenderer.removeListener(AI_ENGINE_OUTPUT, listener);
  },
  onStatus: (handler: (status: "running" | "stopped") => void) => {
    const listener = (_event: Electron.IpcRendererEvent, status: "running" | "stopped") => handler(status);
    ipcRenderer.on(AI_ENGINE_STATUS, listener);
    return () => ipcRenderer.removeListener(AI_ENGINE_STATUS, listener);
  },
  onLog: (handler: (entry: EngineLogEntry) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, entry: EngineLogEntry) => handler(entry);
    ipcRenderer.on(AI_ENGINE_LOG, listener);
    return () => ipcRenderer.removeListener(AI_ENGINE_LOG, listener);
  },
  onError: (handler: (message: string) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, message: string) => handler(message);
    ipcRenderer.on(AI_ENGINE_ERROR, listener);
    return () => ipcRenderer.removeListener(AI_ENGINE_ERROR, listener);
  }
});
