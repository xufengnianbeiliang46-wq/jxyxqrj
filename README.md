# jxy象棋软件

面向职业棋手的中国象棋 AI 分析工具项目。

本仓库当前阶段只进行项目架构初始化，不包含业务代码。各模块独立维护职责边界，后续通过明确的 API、协议和数据模型协作，便于扩展 Windows 桌面版、Web 版、Android 版和移动端能力。

## 项目目标

- Windows 桌面专业版
- 人机 AI 对战
- AI 棋谱分析
- AI 象棋教练
- 棋谱数据库
- 后续扩展 Web 和 Mobile

## 模块结构

```text
jxy象棋软件/
├── 01-产品文档/
│   ├── 产品需求文档.md
│   ├── 技术方案.md
│   └── 开发计划.md
├── 02-UI设计/
│   ├── Windows界面设计.md
│   ├── 木质棋盘设计.md
│   └── 页面原型.md
├── 03-Desktop客户端/
│   └── README.md
├── 04-Frontend前端/
│   └── README.md
├── 05-Backend后端/
│   └── README.md
├── 06-AI引擎/
│   └── README.md
└── 07-数据库/
    └── README.md
```

## 架构原则

1. 模块独立：Desktop、Frontend、Backend、AI 引擎、数据库分别演进，不相互混写代码。
2. 接口先行：模块之间通过 REST API、WebSocket、UCI/XBoard 适配层、数据库模型和棋谱格式协议通信。
3. 职责清晰：UI 只负责交互展示，Backend 负责业务接口编排，AI 引擎负责局面计算，数据库负责持久化。
4. 可扩展：Windows 首发，但 API 和前端组件要为 Web、Android、Mobile 复用预留边界。
5. 专业场景优先：围绕职业棋手的分析深度、棋谱管理、变化图、胜率曲线、推荐着法和复盘解释设计。

## 初期推荐技术方向

- Desktop：Windows 原生壳或 Tauri/Electron 承载前端界面。
- Frontend：React + TypeScript。
- Backend：Python FastAPI。
- AI Engine：Pikafish 进程接入与协议封装。
- Database：SQLite 本地专业版起步，后续可扩展 PostgreSQL / 云同步。

## 当前状态

- 已完成项目架构目录初始化。
- 已创建产品、技术、UI、工程模块说明文档。
- 尚未编写业务代码。
