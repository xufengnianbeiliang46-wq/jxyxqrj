import { describe, expect, it } from "vitest";
import { applyUciLineToLiveAnalysis, createLiveAnalysisSession } from "./LiveAnalysis";

describe("LiveAnalysis", () => {
  it("updates analysis result from realtime UCI info and bestmove lines", () => {
    const session = createLiveAnalysisSession("fen-a");
    const infoResult = applyUciLineToLiveAnalysis(
      session,
      "info depth 10 multipv 1 score cp 35 nodes 120000 nps 600000 hashfull 45 pv h2e2 h9g7"
    );
    const bestMoveResult = applyUciLineToLiveAnalysis(session, "bestmove h2e2 ponder h9g7");

    expect(infoResult).toMatchObject({
      fen: "fen-a",
      evaluation: "+0.35",
      depth: 10,
      nodes: 120000,
      nps: 600000,
      hashfull: 45,
      bestMove: null
    });
    expect(bestMoveResult?.bestMove).toBe("h2e2");
  });
});
