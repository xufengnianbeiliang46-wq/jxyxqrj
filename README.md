# jxy象棋AI

![Version](https://img.shields.io/badge/version-v1.0.0-brightgreen)
![Platform](https://img.shields.io/badge/platform-Windows-blue)
![Engine](https://img.shields.io/badge/engine-Pikafish-orange)
![License](https://img.shields.io/badge/license-GPL--3.0--or--later-lightgrey)

面向职业棋手、象棋教练和高级爱好者的中国象棋 AI 分析工具。

jxy象棋AI 是一个 Windows 桌面版专业象棋分析软件项目，核心目标是把真实 Pikafish 引擎、专业棋盘交互、AI 对弈、棋谱管理和复盘分析整合为一套可长期使用的职业训练与研究工具。项目采用模块化架构，后续可扩展到 Web、Android 和 iOS。

## 项目状态

- 当前版本：`v1.0.0`
- 当前平台：Windows 桌面版
- AI 引擎：Pikafish + NNUE
- 桌面框架：Electron + React + TypeScript
- 数据存储：当前使用本地 Repository / localStorage，后续预留数据库扩展

## 开发状态说明

本仓库当前已经完成 Windows v1.0.0 Release Candidate 的发布整理和 GitHub 同步。主线开发仍在 `frontend-dev` 分支推进，正式版本通过 Git tag 管理。

| 模块 | 状态 |
| --- | --- |
| Windows 桌面端 | v1.0.0 可安装包已生成 |
| Pikafish 引擎 | 已完成真实进程接入与 UCI 验证 |
| AI 对弈 | 已支持真实引擎自动落子 |
| 棋谱管理 | 已支持本地保存、历史加载和导出 |
| AI 复盘 | 已支持评分曲线、错误分类和报告展示 |
| 后端服务 | 预留模块，尚未进入正式开发 |
| Web / Mobile | 路线图阶段 |

## 项目截图

> 当前仓库暂未提交真实截图。截图资源建议放置在 `docs/images/` 目录，并在下方占位区域替换为真实图片。

| 主界面 | AI 分析 |
| --- | --- |
| `docs/images/home.png` | `docs/images/ai-analysis.png` |
| 木质中国象棋棋盘、左侧功能导航、右侧 AI 分析面板 | depth、score、nodes、nps、PV 主变化和最佳着 |

| 历史棋局 | 专业复盘 |
| --- | --- |
| `docs/images/game-history.png` | `docs/images/review-report.png` |
| 保存、加载、删除历史对局，支持继续未完成棋局 | 评分曲线、错误分类、最佳着推荐、关键节点分析 |

| 页面 | 说明 |
| --- | --- |
| 主界面 | 木质中国象棋棋盘、左侧功能导航、右侧 AI 分析面板 |
| AI 对弈 | 玩家走棋后 Pikafish 自动分析并落子 |
| AI 分析 | 显示 depth、score、nodes、nps、PV 主变化和最佳着 |
| 历史棋局 | 保存、加载、删除历史对局，支持继续未完成棋局 |
| 专业复盘 | 评分曲线、错误分类、最佳着推荐、关键节点分析 |

建议补充截图：

- `docs/images/home.png`
- `docs/images/ai-analysis.png`
- `docs/images/game-history.png`
- `docs/images/review-report.png`

## 核心功能

| 能力 | 说明 |
| --- | --- |
| 真实 AI 引擎 | 集成 Pikafish，通过 UCI 协议完成局面分析 |
| AI 对弈 | 玩家走棋后 AI 自动思考并落子 |
| AI 分析面板 | 展示 depth、score、nodes、nps、PV 和最佳着 |
| 棋谱管理 | 保存完整棋局、历史加载、继续未完成对局和导出 |
| 专业复盘 | 自动分析每步质量，标记错误等级并生成复盘报告 |
| 发布打包 | Electron Builder 生成 Windows 安装包并携带引擎资源 |

### 真实 AI 引擎

- 集成 Pikafish 中国象棋引擎。
- 支持 UCI 协议通信。
- 支持 `uci`、`isready`、`position fen`、`go depth` 等标准流程。
- 解析 `bestmove`、`score`、`depth`、`nodes`、`nps` 和 `pv`。
- 支持开发环境与安装包环境的引擎路径自动检测。

### AI 对弈

- 支持玩家与 AI 对弈。
- 玩家走一步后，Pikafish 自动思考并返回最佳着。
- 支持自动落子、悔棋、新游戏、重新开始和暂停 AI。
- 棋盘显示合法走法、最后一步标记和 AI 推荐路线。

### AI 分析面板

- 显示当前引擎状态。
- 显示搜索深度、评分、节点数、NPS、PV 主变化。
- 支持多 PV 分析展示。
- 支持 AI 参数设置：depth、threads、hash、multiPV。

### 棋谱管理

- 保存完整对局记录。
- 保存开始时间、玩家执棋方、AI 等级、引擎版本、每一步走法、AI 评分、搜索深度和 PV 变化。
- 支持历史棋局列表、加载恢复、删除记录和继续未完成棋局。
- 支持 JSON、PGN 和中国象棋标准棋谱文本导出。

### 专业复盘

- 对历史棋局进行逐步 AI 分析。
- 标记最佳着、优秀、正常、疑问、错误、严重错误和致命错误。
- 显示每步实际走法、AI 推荐走法、评分变化、depth 和 PV。
- 支持评分曲线、错误节点标记和关键转折点查看。

## 安装说明

### Windows 用户

1. 前往 GitHub Releases 下载正式安装包。
2. 运行安装包：

```text
jxy.AI.Setup.1.0.0.exe
```

3. 安装完成后启动 `jxy象棋AI`。
4. 首次启动时，软件会自动检测内置 Pikafish 引擎。
5. 如果引擎状态显示为 `Pikafish运行中`，即可开始 AI 分析和对弈。

### 引擎资源

Windows 安装包应包含：

```text
resources/
└── engines/
    ├── pikafish.exe
    └── pikafish.nnue
```

开发环境引擎路径：

```text
./engines/pikafish.exe
```

生产安装环境引擎路径：

```text
process.resourcesPath/engines/pikafish.exe
```

## 使用教程

### 开始 AI 对弈

1. 打开软件。
2. 点击新建棋局。
3. 在棋盘上选择红方棋子并走棋。
4. 等待 Pikafish 返回最佳着。
5. AI 自动落子后，可继续下一回合。

### 查看 AI 分析

1. 在棋盘当前局面停留。
2. 查看右侧 AI 分析面板。
3. 关注评分、depth、PV 主变化和最佳着。
4. 可通过难度设置调整搜索深度、线程数和 Hash。

### 保存棋谱

1. 完成或进行中的棋局可点击保存。
2. 软件会记录完整走法和 AI 分析信息。
3. 在历史棋局页面可重新打开、继续或删除记录。

### 进入复盘

1. 打开历史棋局。
2. 进入复盘页面。
3. 查看每一步评分变化和错误分类。
4. 点击错误节点可跳转对应回合，并查看 AI 推荐变化。

## 项目结构

```text
jxy象棋软件/
├── 01-产品文档/
├── 02-UI设计/
├── 03-Desktop客户端/
│   ├── src/main/
│   ├── assets/
│   └── release/
├── 04-Frontend前端/
│   └── src/
│       ├── ai/
│       ├── components/
│       ├── electron/
│       ├── engine/
│       ├── game/
│       ├── pages/
│       └── review/
├── 05-Backend后端/
├── 06-AI引擎/
├── 07-数据库/
├── docs/
├── engines/
│   ├── pikafish.exe
│   └── pikafish.nnue
├── RELEASE_NOTES.md
└── README.md
```

## 本地开发

### 前端

```bash
cd 04-Frontend前端
npm install
npm run test
npm run typecheck
npm run build
```

### 规则引擎

```bash
cd 06-AI引擎
npm install
npm run test
npm run typecheck
npm run build
```

### Windows 桌面端

```bash
cd 03-Desktop客户端
npm install
npm run build
npm run pack:win
```

## 技术架构

- Desktop：Electron 主进程、IPC、Windows 打包。
- Frontend：React + TypeScript + CSS。
- Engine：TypeScript 中国象棋规则引擎。
- AI：Pikafish UCI 通信、分析队列、PV 解析、引擎状态管理。
- Storage：本地 Repository 模式，预留数据库迁移空间。

## 未来路线图

### v1.x

- 完善 Windows 版本发布流程。
- 优化真实 Pikafish 引擎安装、检测和异常恢复体验。
- 增强棋谱导出格式兼容性。
- 增加更多专业复盘报告模板。

### v2.x

- 引入正式数据库层。
- 增强开局库、棋谱库和分析缓存。
- 完善职业训练中心和长期棋力趋势分析。
- 增加更多可配置 AI 分析策略。

### v3.x

- Web 版本。
- Android / iOS 移动端。
- 云端棋谱同步。
- 多设备训练数据同步。

## 已知限制

- 当前正式发布目标为 Windows 桌面版。
- 本地数据暂未接入正式数据库。
- AI 分析速度取决于本机 CPU、线程数、Hash 设置和 Pikafish 引擎文件状态。
- 如果安全软件阻止 `pikafish.exe` 子进程启动，AI 分析和自动落子可能不可用。

## 许可证

本项目代码采用 GPL-3.0-or-later 许可证发布，详见 [LICENSE](LICENSE)。

Pikafish 引擎和 NNUE 文件遵循其上游项目授权。本仓库如随安装包分发第三方引擎资源，应同时保留对应版权、许可证和来源说明。
