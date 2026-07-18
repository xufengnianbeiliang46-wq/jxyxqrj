const { execFileSync, spawn } = require("node:child_process");
const { join } = require("node:path");

const projectRoot = join(__dirname, "..");
const frontendRoot = join(projectRoot, "..", "04-Frontend前端");

const utf8Env = {
  ...process.env,
  LANG: process.env.LANG || "zh_CN.UTF-8",
  LC_ALL: process.env.LC_ALL || "zh_CN.UTF-8",
  PYTHONUTF8: process.env.PYTHONUTF8 || "1",
  PYTHONIOENCODING: process.env.PYTHONIOENCODING || "utf-8",
  npm_config_unicode: process.env.npm_config_unicode || "true"
};

const commands = {
  "build:renderer": {
    command: "npm",
    args: ["run", "build"],
    cwd: frontendRoot
  },
  "build:main": {
    command: "tsc",
    args: ["-p", "tsconfig.json"],
    cwd: projectRoot
  },
  "copy:renderer": {
    command: "node",
    args: ["scripts/copy-renderer.cjs"],
    cwd: projectRoot
  },
  "check:utf8": {
    command: "node",
    args: ["scripts/check-utf8.cjs"],
    cwd: projectRoot
  },
  "pack:win": {
    command: "electron-builder",
    args: ["--win", "--config", "electron-builder.config.cjs"],
    cwd: projectRoot
  },
  start: {
    command: "electron",
    args: ["."],
    cwd: projectRoot
  }
};

if (process.stdout.setDefaultEncoding) {
  process.stdout.setDefaultEncoding("utf8");
}

if (process.stderr.setDefaultEncoding) {
  process.stderr.setDefaultEncoding("utf8");
}

if (process.platform === "win32") {
  try {
    execFileSync("cmd.exe", ["/d", "/s", "/c", "chcp 65001 > nul"], {
      stdio: "ignore"
    });
  } catch {
    // Keep the command running even if a host shell blocks changing code pages.
  }
}

const scriptName = process.argv[2];
const selected = commands[scriptName];

if (!selected) {
  console.error(`Unknown UTF-8 script: ${scriptName || "(missing)"}`);
  console.error(`Available scripts: ${Object.keys(commands).join(", ")}`);
  process.exit(1);
}

const child =
  process.platform === "win32"
    ? spawn(`chcp 65001 > nul && ${toCommandLine(selected.command, selected.args)}`, {
        cwd: selected.cwd,
        env: utf8Env,
        stdio: "inherit",
        shell: true
      })
    : spawn(selected.command, selected.args, {
        cwd: selected.cwd,
        env: utf8Env,
        stdio: "inherit"
      });

child.on("exit", (code, signal) => {
  if (signal) {
    console.error(`Command stopped by signal: ${signal}`);
    process.exit(1);
  }

  process.exit(code ?? 0);
});

child.on("error", (error) => {
  console.error(error.message);
  process.exit(1);
});

function toCommandLine(command, args) {
  return [command, ...args.map(quoteWindowsArg)].join(" ");
}

function quoteWindowsArg(value) {
  if (/^[A-Za-z0-9._:/\\-]+$/.test(value)) {
    return value;
  }

  return `"${value.replace(/"/g, '\\"')}"`;
}
