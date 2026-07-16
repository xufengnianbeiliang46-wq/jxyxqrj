# 06-AI引擎

本模块当前实现中国象棋基础规则引擎。此阶段不接入 Pikafish，不做 AI 计算，只提供可复用的棋盘、棋子、走法、规则和 FEN 能力。

## 技术栈

- TypeScript
- Vitest

## 项目结构

```text
06-AI引擎/
├── package.json
├── tsconfig.json
├── vitest.config.ts
└── src/
    ├── board.ts
    ├── fen.ts
    ├── index.ts
    ├── move.ts
    ├── pieces.ts
    ├── rules.ts
    ├── rules-engine.test.ts
    ├── types.ts
    └── utils.ts
```

## 安装依赖

```bash
npm install
```

如果 PowerShell 禁止执行 `npm.ps1`，可使用：

```bash
npm.cmd install
```

## 测试

```bash
npm run test
```

## 构建

```bash
npm run build
```

## 已实现

- 9×10 棋盘模型。
- 棋子对象与当前局面状态。
- 帅/将、仕/士、相/象、马、车、炮、兵/卒走法。
- 合法走法生成。
- 非法移动判断。
- 执行移动与撤销移动。
- 将军判断。
- 被将军判断。
- 基础将死判断。
- 红黑方回合。
- FEN 保存和加载。
- 规则引擎接口层，可供 React、Electron、Backend 调用。

## Engine API

```ts
import { XiangqiEngine } from "./src";

const engine = new XiangqiEngine();
const moves = engine.getLegalMoves({ x: 7, y: 7 });
const record = engine.makeMove({ from: { x: 7, y: 7 }, to: { x: 4, y: 7 } });
const state = engine.getBoardState();
engine.undoMove();
```

主要接口：

- `getLegalMoves(from?)`：获取当前玩家全部合法走法，传入坐标时只返回该棋子的合法走法。
- `makeMove(move)`：执行合法走法，返回带起点、终点、棋子、吃子、时间、FEN 前后状态的 `MoveRecord`。
- `undoMove()`：撤销上一步，返回被撤销的 `MoveRecord`，无历史时返回 `null`。
- `getBoardState()`：返回当前玩家、历史棋步、棋盘快照、FEN、将军状态和结束状态。
- `isCheck(color?)`：判断指定方是否被将军，默认判断当前行棋方。
- `isGameOver()`：判断当前局面是否结束。
- `getFEN()` / `loadFEN(fen)`：保存和加载局面。

## 当前不包含

- Pikafish 接入。
- AI 搜索。
- 局面评分。
- 长将、长捉等高级裁判规则。
- 和棋、自然限着等比赛规则。
