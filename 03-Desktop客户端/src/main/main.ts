import { app, BrowserWindow, dialog, ipcMain } from "electron";
import { join } from "node:path";
import { registerAiEngineIpc } from "./aiEngineIpc";
import { EngineInstaller } from "./EngineInstaller";
import { EngineManager } from "./EngineManager";
import { PikafishProcessManager } from "./PikafishProcessManager";

const pikafishManager = new PikafishProcessManager();
const engineManager = new EngineManager({ processManager: pikafishManager });
const engineInstaller = new EngineInstaller({ manager: engineManager });

registerAiEngineIpc(
  ipcMain,
  pikafishManager,
  () => BrowserWindow.getAllWindows().map((window) => window.webContents),
  engineInstaller,
  selectPikafishExecutable
);

function createWindow(): void {
  const window = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1180,
    minHeight: 760,
    title: "jxy象棋AI",
    webPreferences: {
      preload: join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  });

  const devServerUrl = process.env.VITE_DEV_SERVER_URL;

  if (devServerUrl) {
    void window.loadURL(devServerUrl);
    return;
  }

  void window.loadFile(join(__dirname, "../renderer/index.html"));
}

app.whenReady().then(() => {
  createWindow();

  if (!engineInstaller.getEngineStatus().installed) {
    return;
  }

  void pikafishManager.startEngine().catch(() => undefined);
});

app.on("before-quit", () => {
  pikafishManager.stopEngine();
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});

async function selectPikafishExecutable(): Promise<string | null> {
  const result = await dialog.showOpenDialog({
    title: "选择 pikafish.exe",
    properties: ["openFile"],
    filters: [{ name: "Pikafish Engine", extensions: ["exe"] }]
  });

  return result.canceled ? null : result.filePaths[0] ?? null;
}
