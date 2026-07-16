export interface UciTransport {
  start(): Promise<void>;
  stop(): Promise<void>;
  send(command: string): Promise<void> | void;
  onLine(handler: (line: string) => void): () => void;
}

export interface UciScore {
  type: "cp" | "mate";
  value: number;
  display: string;
}

export interface PikafishAnalysis {
  fen: string;
  bestMove: string | null;
  depth: number | null;
  score: UciScore | null;
  principalVariation: string[];
  thinkingTimeMs: number;
  rawLines: string[];
}

export interface AnalyzePositionOptions {
  depth?: number;
  timeoutMs?: number;
}

export interface ParsedUciInfo {
  depth?: number;
  score?: UciScore;
  principalVariation?: string[];
}

const defaultTimeoutMs = 15000;

export class PikafishEngine {
  private running = false;

  constructor(private readonly transport?: UciTransport) {}

  async start(): Promise<void> {
    const transport = this.requireTransport();

    if (this.running) {
      return;
    }

    await transport.start();
    this.running = true;

    const uciReady = this.waitForLine((line) => line === "uciok");
    await this.sendCommand("uci");
    await uciReady;

    const engineReady = this.waitForLine((line) => line === "readyok");
    await this.sendCommand("isready");
    await engineReady;
  }

  async stop(): Promise<void> {
    if (!this.transport || !this.running) {
      return;
    }

    await this.sendCommand("stop");
    await this.transport.stop();
    this.running = false;
  }

  async sendCommand(command: string): Promise<void> {
    const transport = this.requireTransport();
    await transport.send(command);
  }

  async analyzePosition(fen: string, options: AnalyzePositionOptions = {}): Promise<PikafishAnalysis> {
    const transport = this.requireTransport();
    const depth = options.depth ?? 16;
    const timeoutMs = options.timeoutMs ?? defaultTimeoutMs;

    await this.start();

    const rawLines: string[] = [];
    let latestInfo: ParsedUciInfo = {};
    const startTime = now();

    return new Promise<PikafishAnalysis>((resolve, reject) => {
      const timeout = globalThis.setTimeout(() => {
        unsubscribe();
        reject(new Error("Pikafish分析超时"));
      }, timeoutMs);

      const unsubscribe = transport.onLine((line) => {
        rawLines.push(line);

        if (line.startsWith("info ")) {
          latestInfo = {
            ...latestInfo,
            ...parseUciInfoLine(line)
          };
          return;
        }

        const bestMove = parseBestMoveLine(line);

        if (!bestMove) {
          return;
        }

        globalThis.clearTimeout(timeout);
        unsubscribe();
        resolve({
          fen,
          bestMove,
          depth: latestInfo.depth ?? null,
          score: latestInfo.score ?? null,
          principalVariation: latestInfo.principalVariation ?? [],
          thinkingTimeMs: Math.max(0, Math.round(now() - startTime)),
          rawLines
        });
      });

      void this.sendCommand(buildPositionCommand(fen))
        .then(() => this.sendCommand(buildGoDepthCommand(depth)))
        .catch((error) => {
          globalThis.clearTimeout(timeout);
          unsubscribe();
          reject(error);
        });
    });
  }

  private waitForLine(predicate: (line: string) => boolean, timeoutMs = defaultTimeoutMs): Promise<string> {
    const transport = this.requireTransport();

    return new Promise((resolve, reject) => {
      const timeout = globalThis.setTimeout(() => {
        unsubscribe();
        reject(new Error("等待Pikafish响应超时"));
      }, timeoutMs);

      const unsubscribe = transport.onLine((line) => {
        if (!predicate(line)) {
          return;
        }

        globalThis.clearTimeout(timeout);
        unsubscribe();
        resolve(line);
      });
    });
  }

  private requireTransport(): UciTransport {
    if (!this.transport) {
      throw new Error("未配置Pikafish UCI传输层，请在Electron主进程接入Pikafish可执行文件");
    }

    return this.transport;
  }
}

export function buildPositionCommand(fen: string): string {
  return `position fen ${fen}`;
}

export function buildGoDepthCommand(depth: number): string {
  return `go depth ${depth}`;
}

export function parseBestMoveLine(line: string): string | null {
  const match = /^bestmove\s+(\S+)/.exec(line.trim());
  return match?.[1] ?? null;
}

export function parseUciInfoLine(line: string): ParsedUciInfo {
  const tokens = line.trim().split(/\s+/);
  const result: ParsedUciInfo = {};
  const depthIndex = tokens.indexOf("depth");
  const scoreIndex = tokens.indexOf("score");
  const pvIndex = tokens.indexOf("pv");

  if (depthIndex >= 0) {
    const depth = Number.parseInt(tokens[depthIndex + 1], 10);
    if (Number.isFinite(depth)) {
      result.depth = depth;
    }
  }

  if (scoreIndex >= 0) {
    const scoreType = tokens[scoreIndex + 1];
    const value = Number.parseInt(tokens[scoreIndex + 2], 10);

    if ((scoreType === "cp" || scoreType === "mate") && Number.isFinite(value)) {
      result.score = {
        type: scoreType,
        value,
        display: formatUciScore(scoreType, value)
      };
    }
  }

  if (pvIndex >= 0) {
    result.principalVariation = tokens.slice(pvIndex + 1);
  }

  return result;
}

export function formatUciScore(type: UciScore["type"], value: number): string {
  if (type === "mate") {
    return `M${value}`;
  }

  const pawnScore = value / 100;
  return `${pawnScore > 0 ? "+" : ""}${pawnScore.toFixed(2)}`;
}

function now(): number {
  return typeof performance !== "undefined" ? performance.now() : Date.now();
}
