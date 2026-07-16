# 05-Backend后端

## 模块职责

本模块负责 Python FastAPI 后端接口，是 Desktop、Frontend、AI 引擎和数据库之间的业务编排层。

## 负责内容

- 用户与配置接口。
- 棋谱增删改查。
- 棋谱导入导出。
- AI 分析任务管理。
- AI 对战状态管理。
- WebSocket 推送。
- 数据库访问封装。
- AI 引擎适配层调用。

## 不负责内容

- 不实现前端 UI。
- 不直接绘制棋盘。
- 不把 Pikafish 协议细节暴露给前端。
- 不在 API 层散落数据库实现细节。

## API 预留

建议未来按以下分组：

- `/api/health`
- `/api/games`
- `/api/positions`
- `/api/analysis`
- `/api/coach`
- `/api/database`
- `/api/settings`
- `/ws/analysis`
- `/ws/game`

## 扩展原则

- Desktop、Web、Mobile 使用同一套 API 契约。
- 分析任务异步化。
- 引擎结果结构化。
- 数据库访问通过 Repository 层隔离。

## 未来扩展

- 云账号。
- 云同步。
- 远程 AI 分析服务。
- 团队棋谱库。
- 多设备数据同步。
