# jxy象棋AI v1.0.0 Release Notes

## 功能介绍

jxy象棋AI v1.0.0 是面向职业棋手、象棋教练和高级爱好者的 Windows 桌面版中国象棋 AI 分析工具。

本版本包含：

- Windows 桌面客户端，采用 Electron + React + TypeScript 架构。
- 中国象棋 9x10 棋盘、合法走法提示、最后一步标记和悔棋。
- 真实 Pikafish 引擎分析，支持 depth、score、nodes、nps 和 PV 主变化展示。
- AI 对弈模式，玩家走棋后 Pikafish 自动计算并落子。
- AI 引擎状态面板，显示引擎路径、版本、线程、Hash、Depth 和运行状态。
- 棋谱管理，支持保存历史对局、打开历史棋局、继续未完成棋局和删除记录。
- 专业复盘系统，支持逐步分析、评分曲线、最佳着、错误分类和复盘报告。
- 棋谱导出，支持 JSON、PGN 和中国象棋标准棋谱文本格式。

## 安装说明

1. 运行 Windows 安装包 `jxy象棋AI Setup 1.0.0.exe`。
2. 安装完成后启动 `jxy象棋AI`。
3. 首次启动会自动检测随安装包提供的 AI 引擎资源。
4. 正常状态下，AI 状态区域应显示 Pikafish 已安装并运行。

安装包会包含以下引擎资源：

- `resources/engines/pikafish.exe`
- `resources/engines/pikafish.nnue`

开发环境下，引擎路径为：

- `./engines/pikafish.exe`

打包安装后，引擎路径为：

- `process.resourcesPath/engines/pikafish.exe`

## 已知问题

- 当前版本仅发布 Windows 桌面版，Web、Android 和 iOS 仍为后续扩展方向。
- 本地数据暂存于浏览器 localStorage 或现有 Repository 结构中，尚未接入正式数据库。
- AI 分析速度取决于本机 CPU、线程数、Hash 设置和 Pikafish 引擎资源状态。
- 如安全软件阻止 Pikafish 子进程启动，AI 分析和自动落子可能不可用，需要允许本软件运行引擎进程。

## 引擎说明

本版本使用 Pikafish 作为中国象棋 AI 引擎，通过 UCI 协议通信。

软件会执行标准流程：

- `uci`
- `isready`
- `position fen`
- `go depth`

并解析：

- `bestmove`
- `info depth`
- `score cp`
- `score mate`
- `nodes`
- `nps`
- `pv`

Pikafish 引擎和 NNUE 文件作为运行资源随 Windows 安装包一起发布。
