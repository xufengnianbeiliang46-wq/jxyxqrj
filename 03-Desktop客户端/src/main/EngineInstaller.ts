import { spawn, type ChildProcessWithoutNullStreams } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";
import type { EngineStatus } from "./EngineManager";
import { EngineManager } from "./EngineManager";

export interface EngineInstallStatus extends EngineStatus {
  installRequired: boolean;
  message: string;
  uciOk?: boolean;
  readyOk?: boolean;
}

export interface EngineVerifyResult extends EngineInstallStatus {
  ok: boolean;
}

export type SpawnEngineProcess = (
  command: string,
  args: string[],
  options: { cwd: string; windowsHide: boolean }
) => ChildProcessWithoutNullStreams;

export interface EngineInstallerOptions {
  manager?: EngineManager;
  exists?: (path: string) => boolean;
  copyFile?: (source: string, target: string) => void;
  mkdir?: (path: string) => void;
  spawnProcess?: SpawnEngineProcess;
  timeoutMs?: number;
}

export class EngineInstaller {
  private readonly manager: EngineManager;
  private readonly exists: (path: string) => boolean;
  private readonly copyFile: (source: string, target: string) => void;
  private readonly mkdir: (path: string) => void;
  private readonly spawnProcess: SpawnEngineProcess;
  private readonly timeoutMs: number;

  constructor(options: EngineInstallerOptions = {}) {
    this.manager = options.manager ?? new EngineManager();
    this.exists = options.exists ?? existsSync;
    this.copyFile = options.copyFile ?? copyFileSync;
    this.mkdir = options.mkdir ?? ((path) => mkdirSync(path, { recursive: true }));
    this.spawnProcess = options.spawnProcess ?? spawn;
    this.timeoutMs = options.timeoutMs ?? 8000;
  }

  getEngineStatus(): EngineInstallStatus {
    const status = this.manager.getStatus();
    const available = status.installed && (status.running || status.version !== "unknown");

    return {
      ...status,
      available,
      fileValid: status.installed ? (available ? true : undefined) : false,
      installRequired: !status.installed,
      message: status.installed ? "Pikafish引擎已安装" : "未检测到 engines/pikafish.exe"
    };
  }

  installEngine(sourcePath?: string): EngineInstallStatus {
    return this.copyEngineBinary(sourcePath, false);
  }

  updateEngine(sourcePath?: string): EngineInstallStatus {
    return this.copyEngineBinary(sourcePath, true);
  }

  async readVersion(): Promise<string> {
    const result = await this.verifyEngine();
    return result.version;
  }

  async verifyEngine(): Promise<EngineVerifyResult> {
    const status = this.getEngineStatus();

    if (!status.installed) {
      return {
        ...status,
        ok: false,
        available: false,
        fileValid: false,
        uciOk: false,
        readyOk: false,
        message: "AI引擎未安装",
        error: status.error
      };
    }

    const enginePath = status.path;

    return new Promise((resolve) => {
      let stdoutBuffer = "";
      let version = status.version;
      let uciOk = false;
      let readyOk = false;
      let settled = false;
      let engineProcess: ChildProcessWithoutNullStreams | null = null;

      const finish = (message?: string) => {
        if (settled) {
          return;
        }

        settled = true;
        clearTimeout(timeout);
        engineProcess?.kill();
        resolve({
          ...this.getEngineStatus(),
          ok: uciOk && readyOk,
          available: uciOk && readyOk,
          fileValid: uciOk && readyOk,
          version,
          uciOk,
          readyOk,
          message: message ?? (uciOk && readyOk ? "Pikafish UCI通信验证通过" : "Pikafish UCI通信验证失败"),
          error: uciOk && readyOk ? undefined : message
        });
      };

      const timeout = setTimeout(() => finish("Pikafish UCI通信验证超时"), this.timeoutMs);

      try {
        engineProcess = this.spawnProcess(enginePath, [], {
          cwd: dirname(enginePath),
          windowsHide: true
        });
      } catch (error) {
        finish(error instanceof Error ? `Pikafish启动失败：${error.message}` : "Pikafish启动失败");
        return;
      }

      engineProcess.stdout.setEncoding("utf8");
      engineProcess.stderr.setEncoding("utf8");
      engineProcess.once("error", (error) => finish(`Pikafish启动失败：${error.message}`));
      engineProcess.once("spawn", () => {
        engineProcess?.stdin.write("uci\n");
      });
      engineProcess.stdout.on("data", (chunk: string) => {
        stdoutBuffer += chunk;
        const lines = stdoutBuffer.split(/\r?\n/);
        stdoutBuffer = lines.pop() ?? "";

        lines.forEach((line) => {
          const trimmed = line.trim();

          if (trimmed.startsWith("id name ")) {
            version = trimmed.slice("id name ".length);
            this.manager.recordEngineOutput(trimmed);
          }

          if (trimmed === "uciok") {
            uciOk = true;
            engineProcess?.stdin.write("isready\n");
          }

          if (trimmed === "readyok") {
            readyOk = true;
          }

          if (uciOk && readyOk) {
            finish();
          }
        });
      });
    });
  }

  private copyEngineBinary(sourcePath: string | undefined, overwrite: boolean): EngineInstallStatus {
    const targetPath = this.manager.findEnginePath();

    if (!sourcePath) {
      return {
        ...this.getEngineStatus(),
        message: "需要提供 pikafish.exe 源文件路径"
      };
    }

    if (!this.exists(sourcePath)) {
      return {
        ...this.getEngineStatus(),
        fileValid: false,
        available: false,
        message: `源文件不存在：${sourcePath}`
      };
    }

    if (!/\.exe$/i.test(sourcePath)) {
      return {
        ...this.getEngineStatus(),
        fileValid: false,
        available: false,
        message: "请选择有效的 Windows 可执行文件（.exe）"
      };
    }

    if (!overwrite && this.exists(targetPath)) {
      return {
        ...this.getEngineStatus(),
        message: "Pikafish引擎已存在，无需重复安装"
      };
    }

    this.mkdir(dirname(targetPath));
    this.copyFile(sourcePath, targetPath);

    return {
      ...this.manager.getStatus(),
      installed: true,
      installRequired: false,
      available: false,
      fileValid: undefined,
      message: overwrite ? "Pikafish引擎已更新" : "Pikafish引擎已安装"
    };
  }
}
