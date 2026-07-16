export type EngineLogDirection = "send" | "receive" | "status" | "error";

export interface EngineLogEntry {
  direction: EngineLogDirection;
  message: string;
  timestamp: string;
}

export interface EngineRuntimeStatus {
  installed: boolean;
  path: string;
  version: string;
  running: boolean;
  installRequired?: boolean;
  message?: string;
}

export interface EngineRuntimeControls {
  queryStatus?: () => Promise<EngineRuntimeStatus>;
  onLog?: (handler: (entry: EngineLogEntry) => void) => () => void;
  onError?: (handler: (message: string) => void) => () => void;
}

export const defaultEngineRuntimeStatus: EngineRuntimeStatus = {
  installed: false,
  path: "",
  version: "unknown",
  running: false
};
