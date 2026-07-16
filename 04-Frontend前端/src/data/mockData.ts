import type { AnalysisSnapshot, ChessPiece, MoveRecord } from "../types";

export const initialPieces: ChessPiece[] = [
  { id: "b-r1", code: "b01", name: "车", side: "black", start: { x: 0, y: 0 }, number: 1 },
  { id: "b-n1", code: "b02", name: "马", side: "black", start: { x: 1, y: 0 }, number: 2 },
  { id: "b-e1", code: "b03", name: "象", side: "black", start: { x: 2, y: 0 }, number: 3 },
  { id: "b-a1", code: "b04", name: "士", side: "black", start: { x: 3, y: 0 }, number: 4 },
  { id: "b-k", code: "b05", name: "将", side: "black", start: { x: 4, y: 0 }, number: 5 },
  { id: "b-a2", code: "b06", name: "士", side: "black", start: { x: 5, y: 0 }, number: 6 },
  { id: "b-e2", code: "b07", name: "象", side: "black", start: { x: 6, y: 0 }, number: 7 },
  { id: "b-n2", code: "b08", name: "马", side: "black", start: { x: 7, y: 0 }, number: 8 },
  { id: "b-r2", code: "b09", name: "车", side: "black", start: { x: 8, y: 0 }, number: 9 },
  { id: "b-c1", code: "b10", name: "炮", side: "black", start: { x: 1, y: 2 }, number: 10 },
  { id: "b-c2", code: "b11", name: "炮", side: "black", start: { x: 7, y: 2 }, number: 11 },
  { id: "b-p1", code: "b12", name: "卒", side: "black", start: { x: 0, y: 3 }, number: 12 },
  { id: "b-p2", code: "b13", name: "卒", side: "black", start: { x: 2, y: 3 }, number: 13 },
  { id: "b-p3", code: "b14", name: "卒", side: "black", start: { x: 4, y: 3 }, number: 14 },
  { id: "b-p4", code: "b15", name: "卒", side: "black", start: { x: 6, y: 3 }, number: 15 },
  { id: "b-p5", code: "b16", name: "卒", side: "black", start: { x: 8, y: 3 }, number: 16 },
  { id: "r-p1", code: "r01", name: "兵", side: "red", start: { x: 0, y: 6 }, number: 1 },
  { id: "r-p2", code: "r02", name: "兵", side: "red", start: { x: 2, y: 6 }, number: 2 },
  { id: "r-p3", code: "r03", name: "兵", side: "red", start: { x: 4, y: 6 }, number: 3 },
  { id: "r-p4", code: "r04", name: "兵", side: "red", start: { x: 6, y: 6 }, number: 4 },
  { id: "r-p5", code: "r05", name: "兵", side: "red", start: { x: 8, y: 6 }, number: 5 },
  { id: "r-c1", code: "r06", name: "炮", side: "red", start: { x: 1, y: 7 }, number: 6 },
  { id: "r-c2", code: "r07", name: "炮", side: "red", start: { x: 7, y: 7 }, number: 7 },
  { id: "r-r1", code: "r08", name: "车", side: "red", start: { x: 0, y: 9 }, number: 8 },
  { id: "r-n1", code: "r09", name: "马", side: "red", start: { x: 1, y: 9 }, number: 9 },
  { id: "r-e1", code: "r10", name: "相", side: "red", start: { x: 2, y: 9 }, number: 10 },
  { id: "r-a1", code: "r11", name: "仕", side: "red", start: { x: 3, y: 9 }, number: 11 },
  { id: "r-k", code: "r12", name: "帅", side: "red", start: { x: 4, y: 9 }, number: 12 },
  { id: "r-a2", code: "r13", name: "仕", side: "red", start: { x: 5, y: 9 }, number: 13 },
  { id: "r-e2", code: "r14", name: "相", side: "red", start: { x: 6, y: 9 }, number: 14 },
  { id: "r-n2", code: "r15", name: "马", side: "red", start: { x: 7, y: 9 }, number: 15 },
  { id: "r-r2", code: "r16", name: "车", side: "red", start: { x: 8, y: 9 }, number: 16 }
];

export const mockMoves: MoveRecord[] = [
  {
    id: "m1",
    index: 1,
    notation: "炮二平五",
    side: "red",
    pieceId: "r-c2",
    from: { x: 7, y: 7 },
    to: { x: 4, y: 7 },
    evaluation: 35,
    comment: "红方占据中路，进入中炮体系。"
  },
  {
    id: "m2",
    index: 2,
    notation: "马8进7",
    side: "black",
    pieceId: "b-n2",
    from: { x: 7, y: 0 },
    to: { x: 6, y: 2 },
    evaluation: 28,
    comment: "黑方以屏风马应对，保持稳健结构。"
  },
  {
    id: "m3",
    index: 3,
    notation: "马二进三",
    side: "red",
    pieceId: "r-n2",
    from: { x: 7, y: 9 },
    to: { x: 6, y: 7 },
    evaluation: 42,
    comment: "红方右马出动，准备加强中路压力。"
  },
  {
    id: "m4",
    index: 4,
    notation: "车9平8",
    side: "black",
    pieceId: "b-r2",
    from: { x: 8, y: 0 },
    to: { x: 7, y: 0 },
    evaluation: 31,
    comment: "黑方出车牵制红方右翼。"
  }
];

export const mockAnalysis: AnalysisSnapshot = {
  score: "+35",
  bestMove: "炮二平五",
  depth: 25,
  thinkingTime: "3.5s",
  engineStatus: "模拟分析中",
  pvLines: [
    { rank: 1, move: "炮二平五", score: "+0.35", pv: "炮二平五 马8进7 马二进三" },
    { rank: 2, move: "马二进三", score: "+0.21", pv: "马二进三 车9平8 炮八平五" },
    { rank: 3, move: "兵七进一", score: "+0.12", pv: "兵七进一 卒7进1 马八进七" }
  ]
};
