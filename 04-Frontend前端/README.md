# 04-Frontend前端

本模块负责 jxy象棋AI 的 React + TypeScript 前端核心界面。当前阶段使用模拟数据实现真实 UI 组件，不连接 AI 引擎、后端 API 或数据库。

## 技术栈

- React
- TypeScript
- CSS
- Vite
- Vitest

## 项目结构

```text
04-Frontend前端/
├── index.html
├── package.json
├── tsconfig.json
├── tsconfig.app.json
├── tsconfig.node.json
├── vite.config.ts
└── src/
    ├── App.tsx
    ├── main.tsx
    ├── styles.css
    ├── types.ts
    ├── components/
    │   ├── AIAnalysis.tsx
    │   ├── ChessBoard.tsx
    │   ├── MoveList.tsx
    │   ├── Sidebar.tsx
    │   └── StatusBar.tsx
    ├── data/
    │   └── mockData.ts
    └── utils/
        ├── boardModel.ts
        └── boardModel.test.ts
```

## 安装依赖

```bash
npm install
```

如果 PowerShell 禁止执行 `npm.ps1`，可使用：

```bash
npm.cmd install
```

## 开发启动

```bash
npm run dev
```

默认地址：

```text
http://127.0.0.1:5174
```

## 测试

```bash
npm run test
```

## 构建

```bash
npm run build
```

## 当前完成

- 中国象棋棋盘组件。
- 棋步列表组件。
- AI 分析组件。
- 左侧导航、中央棋盘、右侧分析、底部状态栏布局。
- 模拟数据驱动的走法回放。
- 棋盘模型工具函数测试。
- 通过 `XiangQiEngineAdapter` 调用 `06-AI引擎` 的规则引擎接口。
- 真实合法走法提示、执行移动、撤销移动和棋谱记录展示。
- `EngineAnalysisAdapter` 将规则引擎状态转换为 AI 分析面板所需数据。
- AI 面板当前显示局面事实和“等待AI分析”，预留 Pikafish 字段。

## 当前不包含

- 真实 AI 计算。
- Pikafish 通信。
- 后端 API。
- 数据库存取。
- 完整棋规校验。
