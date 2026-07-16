import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";
import type { EngineStatus } from "./EngineManager";
import { EngineManager } from "./EngineManager";

export interface EngineInstallStatus extends EngineStatus {
  installRequired: boolean;
  message: string;
}

export interface EngineInstallerOptions {
  manager?: EngineManager;
  exists?: (path: string) => boolean;
  copyFile?: (source: string, target: string) => void;
  mkdir?: (path: string) => void;
}

export class EngineInstaller {
  private readonly manager: EngineManager;
  private readonly exists: (path: string) => boolean;
  private readonly copyFile: (source: string, target: string) => void;
  private readonly mkdir: (path: string) => void;

  constructor(options: EngineInstallerOptions = {}) {
    this.manager = options.manager ?? new EngineManager();
    this.exists = options.exists ?? existsSync;
    this.copyFile = options.copyFile ?? copyFileSync;
    this.mkdir = options.mkdir ?? ((path) => mkdirSync(path, { recursive: true }));
  }

  getEngineStatus(): EngineInstallStatus {
    const status = this.manager.getStatus();

    return {
      ...status,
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
        message: `源文件不存在：${sourcePath}`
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
      message: overwrite ? "Pikafish引擎已更新" : "Pikafish引擎已安装"
    };
  }
}
