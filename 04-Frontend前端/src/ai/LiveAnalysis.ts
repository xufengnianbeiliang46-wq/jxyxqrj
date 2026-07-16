import type { EngineAnalysisResult } from "./EngineAdapter";
import { parseBestMoveLine, parseUciInfoLine, type ParsedUciInfo, type UciPrincipalVariation } from "./PikafishEngine";

export interface LiveAnalysisSession {
  fen: string;
  startedAt: number;
  bestMove: string | null;
  latestInfo: ParsedUciInfo;
  rawLines: string[];
  variations: Map<number, UciPrincipalVariation>;
}

export function createLiveAnalysisSession(fen: string): LiveAnalysisSession {
  return {
    fen,
    startedAt: now(),
    bestMove: null,
    latestInfo: {},
    rawLines: [],
    variations: new Map()
  };
}

export function applyUciLineToLiveAnalysis(session: LiveAnalysisSession, line: string): EngineAnalysisResult | null {
  session.rawLines.push(line);

  if (line.startsWith("info ")) {
    const parsedInfo = parseUciInfoLine(line);

    if (parsedInfo.multiPV === undefined || parsedInfo.multiPV === 1) {
      session.latestInfo = {
        ...session.latestInfo,
        ...parsedInfo
      };
    }

    recordVariation(session, parsedInfo);
    return buildAnalysisResult(session);
  }

  const bestMove = parseBestMoveLine(line);

  if (!bestMove) {
    return null;
  }

  session.bestMove = bestMove;
  return buildAnalysisResult(session);
}

function buildAnalysisResult(session: LiveAnalysisSession): EngineAnalysisResult {
  const variations = Array.from(session.variations.values()).sort((left, right) => left.rank - right.rank);
  const primaryVariation = variations[0];

  return {
    fen: session.fen,
    bestMove: session.bestMove,
    evaluation: primaryVariation?.score?.display ?? session.latestInfo.score?.display ?? null,
    score: primaryVariation?.score ?? session.latestInfo.score ?? null,
    depth: primaryVariation?.depth ?? session.latestInfo.depth ?? null,
    nodes: primaryVariation?.nodes ?? session.latestInfo.nodes ?? null,
    nps: primaryVariation?.nps ?? session.latestInfo.nps ?? null,
    hashfull: primaryVariation?.hashfull ?? session.latestInfo.hashfull ?? null,
    thinkingTimeMs: Math.max(0, Math.round(now() - session.startedAt)),
    principalVariation: primaryVariation?.moves ?? session.latestInfo.principalVariation ?? [],
    variations,
    source: "pikafish",
    rawLines: [...session.rawLines]
  };
}

function recordVariation(session: LiveAnalysisSession, info: ParsedUciInfo): void {
  if (!info.principalVariation || info.principalVariation.length === 0) {
    return;
  }

  const rank = info.multiPV ?? 1;
  const previous = session.variations.get(rank);
  session.variations.set(rank, {
    rank,
    depth: info.depth ?? previous?.depth ?? null,
    score: info.score ?? previous?.score ?? null,
    nodes: info.nodes ?? previous?.nodes ?? null,
    nps: info.nps ?? previous?.nps ?? null,
    hashfull: info.hashfull ?? previous?.hashfull ?? null,
    moves: info.principalVariation
  });
}

function now(): number {
  return typeof performance !== "undefined" ? performance.now() : Date.now();
}
