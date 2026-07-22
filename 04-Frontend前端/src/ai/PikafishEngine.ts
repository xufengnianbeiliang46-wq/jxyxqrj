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
  nodes: number | null;
  nps: number | null;
  hashfull: number | null;
  principalVariation: string[];
  variations: UciPrincipalVariation[];
  thinkingTimeMs: number;
  rawLines: string[];
}

export interface AnalyzePositionOptions {
  depth?: number;
  moveTimeMs?: number;
  threads?: number;
  hash?: number;
  multiPV?: number;
  signal?: AbortSignal;
  timeoutMs?: number;
}

export interface ParsedUciInfo {
  depth?: number;
  multiPV?: number;
  score?: UciScore;
  nodes?: number;
  nps?: number;
  hashfull?: number;
  principalVariation?: string[];
}

export interface UciPrincipalVariation {
  rank: number;
  depth: number | null;
  score: UciScore | null;
  nodes: number | null;
  nps: number | null;
  hashfull: number | null;
  moves: string[];
}

export interface UciBoardPosition {
  x: number;
  y: number;
}

export interface ParsedUciMove {
  from: UciBoardPosition;
  to: UciBoardPosition;
}

const defaultTimeoutMs = 15000;
const fileLetters = "abcdefghi";
export type PikafishFenSide = "w" | "b";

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
    const analysisFen = normalizeFenSideToMove(fen);
    logAnalysisSideSync(fen, analysisFen);

    throwIfAborted(options.signal);
    await this.start();
    throwIfAborted(options.signal);
    await this.applyAnalysisOptions(options);
    throwIfAborted(options.signal);

    const rawLines: string[] = [];
    let latestInfo: ParsedUciInfo = {};
    const variations = new Map<number, UciPrincipalVariation>();
    const startTime = now();

    return new Promise<PikafishAnalysis>((resolve, reject) => {
      let settled = false;
      let unsubscribe: () => void = () => undefined;
      let timeout: ReturnType<typeof globalThis.setTimeout>;

      const abortAnalysis = () => {
        void this.sendCommand("stop").catch(() => undefined);
        rejectAnalysis(new Error("分析任务已取消"));
      };

      const rejectAnalysis = (error: Error) => {
        if (settled) {
          return;
        }

        settled = true;
        globalThis.clearTimeout(timeout);
        options.signal?.removeEventListener("abort", abortAnalysis);
        unsubscribe();
        reject(error);
      };

      const resolveAnalysis = (analysis: PikafishAnalysis) => {
        if (settled) {
          return;
        }

        settled = true;
        globalThis.clearTimeout(timeout);
        options.signal?.removeEventListener("abort", abortAnalysis);
        unsubscribe();
        resolve(analysis);
      };

      timeout = globalThis.setTimeout(() => {
        rejectAnalysis(new Error("Pikafish分析超时"));
      }, timeoutMs);
      options.signal?.addEventListener("abort", abortAnalysis, { once: true });

      unsubscribe = transport.onLine((line) => {
        rawLines.push(line);

        if (line.startsWith("info ")) {
          const parsedInfo = parseUciInfoLine(line);
          if (parsedInfo.multiPV === undefined || parsedInfo.multiPV === 1) {
            latestInfo = {
              ...latestInfo,
              ...parsedInfo
            };
          }
          recordVariation(variations, parsedInfo);
          return;
        }

        const bestMove = parseBestMoveLine(line);

        if (!bestMove) {
          return;
        }

        const sortedVariations = Array.from(variations.values()).sort((left, right) => left.rank - right.rank);
        const primaryVariation = sortedVariations[0];
        resolveAnalysis({
          fen: analysisFen,
          bestMove,
          depth: primaryVariation?.depth ?? latestInfo.depth ?? null,
          score: primaryVariation?.score ?? latestInfo.score ?? null,
          nodes: primaryVariation?.nodes ?? latestInfo.nodes ?? null,
          nps: primaryVariation?.nps ?? latestInfo.nps ?? null,
          hashfull: primaryVariation?.hashfull ?? latestInfo.hashfull ?? null,
          principalVariation: primaryVariation?.moves ?? latestInfo.principalVariation ?? [],
          variations: sortedVariations,
          thinkingTimeMs: Math.max(0, Math.round(now() - startTime)),
          rawLines
        });
      });

      void this.sendCommand(buildPositionCommand(analysisFen))
        .then(() => this.sendCommand(buildGoCommand(depth, options.moveTimeMs)))
        .catch((error) => {
          rejectAnalysis(error instanceof Error ? error : new Error("Pikafish分析失败"));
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

  private async applyAnalysisOptions(options: AnalyzePositionOptions): Promise<void> {
    const commands = [
      options.threads ? `setoption name Threads value ${options.threads}` : null,
      options.hash ? `setoption name Hash value ${options.hash}` : null,
      options.multiPV ? `setoption name MultiPV value ${options.multiPV}` : null
    ].filter((command): command is string => Boolean(command));

    for (const command of commands) {
      await this.sendCommand(command);
    }
  }
}

export function buildPositionCommand(fen: string): string {
  return `position fen ${fen}`;
}

export function normalizeFenSideToMove(fen: string): string {
  const parts = fen.trim().split(/\s+/);

  if (parts.length < 2) {
    return fen;
  }

  const side = getFenSideToMove(fen);

  if (!side) {
    return fen;
  }

  parts[1] = side;
  return parts.join(" ");
}

export function getFenSideToMove(fen: string): PikafishFenSide | null {
  const side = readFenSideToken(fen);

  if (side === "w" || side === "r" || side === "red") {
    return "w";
  }

  if (side === "b" || side === "black") {
    return "b";
  }

  return null;
}

export function buildGoDepthCommand(depth: number): string {
  return `go depth ${depth}`;
}

export function buildGoCommand(depth: number, moveTimeMs?: number): string {
  return moveTimeMs ? `go depth ${depth} movetime ${moveTimeMs}` : buildGoDepthCommand(depth);
}

export function parseBestMoveLine(line: string): string | null {
  const match = /^bestmove\s+(\S+)/.exec(line.trim());
  return match?.[1] ?? null;
}

export function parseUciMove(move: string): ParsedUciMove | null {
  const match = /^([a-i])([0-9])([a-i])([0-9])/.exec(move.trim());

  if (!match) {
    return null;
  }

  return {
    from: {
      x: fileLetters.indexOf(match[1]),
      y: uciRankToBoardRow(match[2])
    },
    to: {
      x: fileLetters.indexOf(match[3]),
      y: uciRankToBoardRow(match[4])
    }
  };
}

export function positionsToUciMove(from: UciBoardPosition, to: UciBoardPosition): string {
  const fromFile = fileLetters[from.x];
  const toFile = fileLetters[to.x];

  if (!fromFile || !toFile || !isBoardRow(from.y) || !isBoardRow(to.y)) {
    return "";
  }

  return `${fromFile}${boardRowToUciRank(from.y)}${toFile}${boardRowToUciRank(to.y)}`;
}

export function parseUciInfoLine(line: string): ParsedUciInfo {
  const tokens = line.trim().split(/\s+/);
  const result: ParsedUciInfo = {};
  const depthIndex = tokens.indexOf("depth");
  const multiPVIndex = tokens.indexOf("multipv");
  const scoreIndex = tokens.indexOf("score");
  const nodesIndex = tokens.indexOf("nodes");
  const npsIndex = tokens.indexOf("nps");
  const hashfullIndex = tokens.indexOf("hashfull");
  const pvIndex = tokens.indexOf("pv");

  assignInteger(result, "depth", readInteger(tokens, depthIndex));
  assignInteger(result, "multiPV", readInteger(tokens, multiPVIndex));
  assignInteger(result, "nodes", readInteger(tokens, nodesIndex));
  assignInteger(result, "nps", readInteger(tokens, npsIndex));
  assignInteger(result, "hashfull", readInteger(tokens, hashfullIndex));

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

function logAnalysisSideSync(inputFen: string, analysisFen: string): void {
  console.info("[PikafishEngine] analyzePosition side sync", {
    currentSide: readFenSideToken(inputFen) ?? "unknown",
    fen: analysisFen,
    expectedSide: getFenSideToMove(inputFen) ?? "unknown"
  });
}

function readFenSideToken(fen: string): string | null {
  return fen.trim().split(/\s+/)[1]?.toLowerCase() ?? null;
}

function uciRankToBoardRow(rank: string): number {
  return 9 - Number.parseInt(rank, 10);
}

function boardRowToUciRank(row: number): number {
  return 9 - row;
}

function isBoardRow(row: number): boolean {
  return Number.isInteger(row) && row >= 0 && row <= 9;
}

function throwIfAborted(signal?: AbortSignal): void {
  if (signal?.aborted) {
    throw new Error("分析任务已取消");
  }
}

function readInteger(tokens: string[], index: number): number | undefined {
  if (index < 0) {
    return undefined;
  }

  const value = Number.parseInt(tokens[index + 1], 10);
  return Number.isFinite(value) ? value : undefined;
}

function assignInteger(
  result: ParsedUciInfo,
  key: "depth" | "multiPV" | "nodes" | "nps" | "hashfull",
  value: number | undefined
): void {
  if (value !== undefined) {
    result[key] = value;
  }
}

function recordVariation(variations: Map<number, UciPrincipalVariation>, info: ParsedUciInfo): void {
  if (!info.principalVariation || info.principalVariation.length === 0) {
    return;
  }

  const rank = info.multiPV ?? 1;
  const previous = variations.get(rank);
  variations.set(rank, {
    rank,
    depth: info.depth ?? previous?.depth ?? null,
    score: info.score ?? previous?.score ?? null,
    nodes: info.nodes ?? previous?.nodes ?? null,
    nps: info.nps ?? previous?.nps ?? null,
    hashfull: info.hashfull ?? previous?.hashfull ?? null,
    moves: info.principalVariation
  });
}
