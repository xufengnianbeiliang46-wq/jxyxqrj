import { spawn, type ChildProcessWithoutNullStreams } from "node:child_process";
import { EventEmitter } from "node:events";
import { existsSync } from "node:fs";
import { dirname } from "node:path";

export type SmokeSpawnPikafishProcess = (
  command: string,
  args: string[],
  options: { cwd: string; windowsHide: boolean }
) => ChildProcessWithoutNullStreams;

export interface PikafishSmokeTestOptions {
  enginePath: string;
  fen: string;
  depth?: number;
  timeoutMs?: number;
  spawnProcess?: SmokeSpawnPikafishProcess;
  exists?: (path: string) => boolean;
}

export interface PikafishSmokeTestResult {
  ok: boolean;
  enginePath: string;
  version: string;
  depth: number;
  bestMove: string | null;
  lines: string[];
  error?: string;
}

export async function runPikafishSmokeTest(options: PikafishSmokeTestOptions): Promise<PikafishSmokeTestResult> {
  const depth = options.depth ?? 10;
  const timeoutMs = options.timeoutMs ?? 30000;
  const fileExists = options.exists ?? existsSync;
  const enginePath = options.enginePath;

  if (!fileExists(enginePath)) {
    return {
      ok: false,
      enginePath,
      version: "unknown",
      depth,
      bestMove: null,
      lines: [],
      error: `未检测到AI引擎文件：${enginePath}`
    };
  }

  const spawnProcess = options.spawnProcess ?? spawn;
  const engineProcess = spawnProcess(enginePath, [], {
    cwd: dirname(enginePath),
    windowsHide: true
  });
  const lineEmitter = new EventEmitter();
  const lines: string[] = [];
  let stdoutBuffer = "";
  let stderrBuffer = "";
  let version = "unknown";

  const handleLine = (line: string, isError = false) => {
    const trimmed = line.trim();
    if (!trimmed) {
      return;
    }

    lines.push(trimmed);
    if (trimmed.toLowerCase().startsWith("id name ")) {
      version = trimmed.slice("id name ".length);
    }
    lineEmitter.emit(isError ? "stderr-line" : "line", trimmed);
  };

  engineProcess.stdout.setEncoding("utf8");
  engineProcess.stderr.setEncoding("utf8");
  engineProcess.stdout.on("data", (chunk: string) => {
    const parsed = readCompleteLines(stdoutBuffer + chunk);
    stdoutBuffer = parsed.rest;
    parsed.lines.forEach((line) => handleLine(line));
  });
  engineProcess.stderr.on("data", (chunk: string) => {
    const parsed = readCompleteLines(stderrBuffer + chunk);
    stderrBuffer = parsed.rest;
    parsed.lines.forEach((line) => handleLine(line, true));
  });

  try {
    await waitForSpawn(engineProcess, timeoutMs);

    const uciOk = waitForLine(lineEmitter, (line) => line === "uciok", "等待 uciok 超时", timeoutMs);
    sendCommand(engineProcess, "uci");
    await uciOk;

    const readyOk = waitForLine(lineEmitter, (line) => line === "readyok", "等待 readyok 超时", timeoutMs);
    sendCommand(engineProcess, "isready");
    await readyOk;

    const bestMoveLine = waitForLine(
      lineEmitter,
      (line) => parseBestMove(line) !== null,
      "等待 bestmove 超时",
      timeoutMs
    );
    sendCommand(engineProcess, `position fen ${options.fen}`);
    sendCommand(engineProcess, `go depth ${depth}`);
    const bestMove = parseBestMove(await bestMoveLine);

    return {
      ok: Boolean(bestMove),
      enginePath,
      version,
      depth,
      bestMove,
      lines
    };
  } catch (error) {
    return {
      ok: false,
      enginePath,
      version,
      depth,
      bestMove: null,
      lines,
      error: error instanceof Error ? error.message : "Pikafish Smoke Test失败"
    };
  } finally {
    try {
      sendCommand(engineProcess, "quit");
    } catch {
      // The process may already have exited after a failed smoke test.
    }

    engineProcess.kill();
  }
}

function sendCommand(engineProcess: ChildProcessWithoutNullStreams, command: string): void {
  engineProcess.stdin.write(`${command}\n`);
}

function parseBestMove(line: string): string | null {
  const match = /^bestmove\s+(\S+)/.exec(line.trim());
  return match?.[1] ?? null;
}

function readCompleteLines(buffer: string): { lines: string[]; rest: string } {
  const lines = buffer.split(/\r?\n/);
  return {
    lines: lines.slice(0, -1),
    rest: lines[lines.length - 1] ?? ""
  };
}

function waitForSpawn(engineProcess: ChildProcessWithoutNullStreams, timeoutMs: number): Promise<void> {
  return new Promise((resolveReady, rejectReady) => {
    const timeout = setTimeout(() => {
      cleanup();
      rejectReady(new Error("等待Pikafish进程启动超时"));
    }, timeoutMs);
    const onSpawn = () => {
      cleanup();
      resolveReady();
    };
    const onError = (error: Error) => {
      cleanup();
      rejectReady(new Error(`Pikafish启动失败：${error.message}`));
    };
    const cleanup = () => {
      clearTimeout(timeout);
      engineProcess.off("spawn", onSpawn);
      engineProcess.off("error", onError);
    };

    engineProcess.once("spawn", onSpawn);
    engineProcess.once("error", onError);
  });
}

function waitForLine(
  lineEmitter: EventEmitter,
  predicate: (line: string) => boolean,
  timeoutMessage: string,
  timeoutMs: number
): Promise<string> {
  return new Promise((resolveReady, rejectReady) => {
    const timeout = setTimeout(() => {
      cleanup();
      rejectReady(new Error(timeoutMessage));
    }, timeoutMs);
    const onLine = (line: string) => {
      if (!predicate(line)) {
        return;
      }

      cleanup();
      resolveReady(line);
    };
    const cleanup = () => {
      clearTimeout(timeout);
      lineEmitter.off("line", onLine);
    };

    lineEmitter.on("line", onLine);
  });
}
