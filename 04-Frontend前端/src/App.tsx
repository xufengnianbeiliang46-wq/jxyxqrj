import { useEffect, useMemo, useRef, useState } from "react";
import { AnalysisQueue } from "./ai/AnalysisQueue";
import { AnalysisCache } from "./ai/AnalysisCache";
import { BatchAnalysis, type BatchAnalysisProgress, type BatchAnalysisStatus } from "./ai/BatchAnalysis";
import { type EngineAnalysisResult, PikafishEngineAdapter } from "./ai/EngineAdapter";
import { createRendererUciTransport } from "./ai/ElectronUciTransport";
import { EngineLogger } from "./ai/EngineLogger";
import { defaultEngineRuntimeStatus, type EngineLogEntry, type EngineRuntimeStatus } from "./ai/EngineRuntime";
import { engineDifficultyPresets } from "./ai/engine.config";
import { applyUciLineToLiveAnalysis, createLiveAnalysisSession, type LiveAnalysisSession } from "./ai/LiveAnalysis";
import { PikafishEngine } from "./ai/PikafishEngine";
import { parseUciMove } from "./ai/PvNotation";
import { AIAnalysis } from "./components/AIAnalysis";
import { AIEnginePanel } from "./components/AIEnginePanel";
import { AIPlayPanel, type AIPlayStatus } from "./components/AIPlayPanel";
import { AISettings, loadAISettings, normalizeAISettings, saveAISettings } from "./components/AISettings";
import { ChessBoard } from "./components/ChessBoard";
import { MoveList } from "./components/MoveList";
import { Sidebar } from "./components/Sidebar";
import { StatusBar } from "./components/StatusBar";
import { EngineAnalysisAdapter } from "./engine/EngineAnalysisAdapter";
import { XiangQiEngineAdapter, formatPosition, pieceDisplayName, type BoardState, type Color, type MoveRecord, type Piece, type Position } from "./engine/XiangQiEngineAdapter";
import { downloadGameExport, type GameExportFormat } from "./game/GameExporter";
import { createGameMoveAnalysis, createGameRecord, type GameMoveAnalysis, type GameRecord } from "./game/GameRecord";
import { GameRepository } from "./game/GameRepository";
import { moveRecordToNotation } from "./game/MoveNotation";
import { OpeningAnalyzer } from "./opening/OpeningAnalyzer";
import { OpeningRepository } from "./opening/OpeningRepository";
import { GameLibrary } from "./pages/GameLibrary";
import { AITestPage } from "./pages/AITestPage";
import { EngineSetupPage } from "./pages/EngineSetupPage";
import { HistoryGamesPage } from "./pages/HistoryGamesPage";
import { OpeningLibrary } from "./pages/OpeningLibrary";
import { CareerTrainingCenter } from "./pages/CareerTrainingCenter";
import { ReviewCenter } from "./pages/ReviewCenter";
import { ReviewReport } from "./pages/ReviewReport";
import { TrainingCenter } from "./pages/TrainingCenter";
import { ReviewEngine } from "./review/ReviewEngine";
import { downloadReviewExport, type ReviewExportFormat } from "./review/ReviewExporter";
import { ReviewRepository } from "./review/ReviewRepository";
import { reviewsToGameAnalysis, type ReviewSession } from "./review/ReviewRecord";
import { generateCoachReport } from "./training/CoachReport";
import { analyzeErrorTrend } from "./training/ErrorTrendAnalyzer";
import { MistakeLibrary } from "./training/MistakeLibrary";
import { createPlayerProfile } from "./training/PlayerProfile";
import { calculatePlayerRating } from "./training/RatingSystem";
import { TrainingGenerator } from "./training/TrainingGenerator";
import { generateTrainingPlan } from "./training/TrainingPlanGenerator";
import { TrainingProgressRepository } from "./training/TrainingProgress";
import { TrainingRepository } from "./training/TrainingRepository";
import { calculateTrainingStatistics } from "./training/TrainingTask";
import type { PageKey } from "./types";

const testAnalysisFen = "rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKABNR w - - 0 1";

export default function App() {
  const engine = useMemo(() => new XiangQiEngineAdapter(), []);
  const gameRepository = useMemo(() => new GameRepository(), []);
  const openingRepository = useMemo(() => new OpeningRepository(), []);
  const trainingRepository = useMemo(() => new TrainingRepository(), []);
  const reviewRepository = useMemo(() => new ReviewRepository(), []);
  const mistakeLibrary = useMemo(() => new MistakeLibrary(), []);
  const trainingProgressRepository = useMemo(() => new TrainingProgressRepository(), []);
  const engineLogger = useMemo(() => new EngineLogger(), []);
  const analysisCache = useMemo(() => new AnalysisCache(), []);
  const [engineConfig, setEngineConfig] = useState(() => loadAISettings());
  const uciTransport = useMemo(() => createRendererUciTransport(), []);
  const pikafishEngine = useMemo(() => new PikafishEngine(uciTransport), [uciTransport]);
  const aiEngineAdapter = useMemo(() => new PikafishEngineAdapter(pikafishEngine), [pikafishEngine]);
  const reviewEngine = useMemo(() => new ReviewEngine(aiEngineAdapter), [aiEngineAdapter]);
  const batchAnalysis = useMemo(() => new BatchAnalysis(aiEngineAdapter, analysisCache), [aiEngineAdapter, analysisCache]);
  const analysisQueue = useMemo(() => new AnalysisQueue(aiEngineAdapter), [aiEngineAdapter]);
  const [activePage, setActivePage] = useState<PageKey>("home");
  const [boardState, setBoardState] = useState<BoardState>(() => engine.getBoardState());
  const [initialFen, setInitialFen] = useState(() => engine.getBoardState().fen);
  const [gameStartedAt, setGameStartedAt] = useState(() => new Date().toISOString());
  const [gameMoveAnalyses, setGameMoveAnalyses] = useState<GameMoveAnalysis[]>([]);
  const [savedGamesVersion, setSavedGamesVersion] = useState(0);
  const [savedOpeningsVersion, setSavedOpeningsVersion] = useState(0);
  const [savedTrainingVersion, setSavedTrainingVersion] = useState(0);
  const [savedReviewsVersion, setSavedReviewsVersion] = useState(0);
  const [trainingProgressVersion, setTrainingProgressVersion] = useState(0);
  const [activeReviewGameId, setActiveReviewGameId] = useState<string | null>(null);
  const [aiAnalysisResult, setAiAnalysisResult] = useState<EngineAnalysisResult | null>(null);
  const [engineStatus, setEngineStatus] = useState<"idle" | "starting" | "calculating" | "completed" | "error">("idle");
  const [engineRuntimeStatus, setEngineRuntimeStatus] = useState<EngineRuntimeStatus>(() => ({
    ...defaultEngineRuntimeStatus,
    path: engineConfig.path
  }));
  const [engineVerificationStatus, setEngineVerificationStatus] = useState<EngineRuntimeStatus | null>(null);
  const [batchProgress, setBatchProgress] = useState<BatchAnalysisProgress | null>(null);
  const [batchStatus, setBatchStatus] = useState<BatchAnalysisStatus>("idle");
  const [engineLogs, setEngineLogs] = useState<EngineLogEntry[]>(() => engineLogger.list().slice(0, 28));
  const [selectedPosition, setSelectedPosition] = useState<Position | null>(null);
  const [legalTargets, setLegalTargets] = useState<Position[]>([]);
  const [statusMessage, setStatusMessage] = useState("就绪");
  const [aiPlayEnabled, setAiPlayEnabled] = useState(false);
  const [aiPlayPaused, setAiPlayPaused] = useState(false);
  const [aiPlayStatus, setAiPlayStatus] = useState<AIPlayStatus>("idle");
  const activeAnalysisTaskId = useRef<string | null>(null);
  const aiPlayAbortController = useRef<AbortController | null>(null);
  const liveAnalysisSession = useRef<LiveAnalysisSession | null>(null);
  const currentFenRef = useRef(boardState.fen);
  const playerSide: Color = "red";
  const aiSide: Color = "black";

  const lastMove = boardState.history.length > 0 ? boardState.history[boardState.history.length - 1] : null;
  const activeAiAnalysis = aiAnalysisResult?.fen === boardState.fen ? aiAnalysisResult : null;
  const analysisState = useMemo(
    () =>
      EngineAnalysisAdapter.fromBoardState(boardState, activeAiAnalysis, {
        engineStatus,
        config: engineConfig
      }),
    [boardState, activeAiAnalysis, engineStatus, engineConfig]
  );
  const savedGames = useMemo(() => gameRepository.listGames(), [gameRepository, savedGamesVersion]);
  const savedOpenings = useMemo(() => openingRepository.listOpenings(), [openingRepository, savedOpeningsVersion]);
  const savedTrainingTasks = useMemo(() => trainingRepository.listTasks(), [trainingRepository, savedTrainingVersion]);
  const trainingStatistics = useMemo(() => calculateTrainingStatistics(savedTrainingTasks), [savedTrainingTasks]);
  const savedReviews = useMemo(() => reviewRepository.listReviews(), [reviewRepository, savedReviewsVersion]);
  const savedReviewSessions = useMemo(() => reviewRepository.listReviewSessions(), [reviewRepository, savedReviewsVersion]);
  const mistakeRecords = useMemo(() => mistakeLibrary.refreshFromReviews(savedReviews), [mistakeLibrary, savedReviews]);
  const trainingAttempts = useMemo(() => trainingProgressRepository.listAttempts(), [trainingProgressRepository, trainingProgressVersion]);
  const trainingProgress = useMemo(() => trainingProgressRepository.getSummary(mistakeRecords), [trainingProgressRepository, trainingProgressVersion, mistakeRecords]);
  const coachReport = useMemo(() => generateCoachReport(savedTrainingTasks, mistakeRecords, trainingProgress), [savedTrainingTasks, mistakeRecords, trainingProgress]);
  const errorTrend = useMemo(() => analyzeErrorTrend(mistakeRecords, trainingAttempts), [mistakeRecords, trainingAttempts]);
  const playerRating = useMemo(() => calculatePlayerRating(savedTrainingTasks, mistakeRecords, trainingProgress), [savedTrainingTasks, mistakeRecords, trainingProgress]);
  const playerProfile = useMemo(
    () => createPlayerProfile(savedGames, savedReviewSessions, trainingProgress, errorTrend, playerRating),
    [savedGames, savedReviewSessions, trainingProgress, errorTrend, playerRating]
  );
  const sevenDayTrainingPlan = useMemo(() => generateTrainingPlan(7, coachReport, mistakeRecords, trainingProgress), [coachReport, mistakeRecords, trainingProgress]);
  const thirtyDayTrainingPlan = useMemo(() => generateTrainingPlan(30, coachReport, mistakeRecords, trainingProgress), [coachReport, mistakeRecords, trainingProgress]);
  const currentMoveText = lastMove
    ? `${boardState.history.length}. ${pieceDisplayName(lastMove.piece)} ${formatPosition(lastMove.from)}→${formatPosition(lastMove.to)}`
    : "初始局面";
  const aiRecommendedMove = useMemo(() => (activeAiAnalysis?.bestMove ? parseUciMove(activeAiAnalysis.bestMove) : null), [activeAiAnalysis?.bestMove]);
  const boardThinkingText =
    aiPlayStatus === "thinking"
      ? `AI思考 ${activeAiAnalysis?.depth ? `Depth ${activeAiAnalysis.depth}` : `Depth ${engineConfig.depth}`} · ${
          activeAiAnalysis?.evaluation ?? "计算中"
        } · ${activeAiAnalysis?.principalVariation[0] ?? "等待PV"}`
      : currentMoveText;

  const currentSummary = useMemo(() => {
    if (!lastMove) {
      return "当前显示初始局面，等待选择棋步。";
    }

    return `${pieceDisplayName(lastMove.piece)} 从 ${formatPosition(lastMove.from)} 到 ${formatPosition(lastMove.to)}。${
      lastMove.captured ? `吃掉 ${pieceDisplayName(lastMove.captured)}。` : "未发生吃子。"
    }`;
  }, [lastMove]);

  useEffect(() => {
    currentFenRef.current = boardState.fen;
  }, [boardState.fen]);

  useEffect(() => {
    if (statusMessage === "就绪") return;

    const timer = window.setTimeout(() => setStatusMessage("就绪"), 2200);
    return () => window.clearTimeout(timer);
  }, [statusMessage]);

  useEffect(() => {
    let active = true;
    const startupLog = engineLogger.write({
      direction: "status",
      message: "AI分析界面启动",
      timestamp: new Date().toISOString()
    });
    setEngineLogs((logs) => prependEngineLog(logs, startupLog));
    const refreshStatus = () => {
      void uciTransport
        .queryStatus?.()
        .then((status) => {
          if (active) {
            setEngineRuntimeStatus(status);
            if (!status.installed) {
              setStatusMessage("未安装AI引擎");
            }
          }
        })
        .catch((error) => {
          if (active) {
            setEngineRuntimeStatus((status) => ({
              ...status,
              running: false,
              version: status.version || "unknown"
            }));
            engineLogger.write({
              direction: "error",
              message: error instanceof Error ? error.message : "引擎状态查询失败",
              timestamp: new Date().toISOString()
            });
            setEngineLogs((logs) =>
              prependEngineLog(logs, {
                direction: "error",
                message: error instanceof Error ? error.message : "引擎状态查询失败",
                timestamp: new Date().toISOString()
              })
            );
          }
        });
    };

    const cleanupLog = uciTransport.onLog?.((entry) => {
      engineLogger.write(entry);
      setEngineLogs((logs) => prependEngineLog(logs, entry));
      setEngineRuntimeStatus((status) => updateRuntimeStatusFromLog(status, entry));
      updateLiveAnalysisFromLog(entry, liveAnalysisSession.current, setAiAnalysisResult);
    });
    const cleanupError = uciTransport.onError?.((message) => {
      const entry: EngineLogEntry = {
        direction: "error",
        message,
        timestamp: new Date().toISOString()
      };
      engineLogger.write(entry);
      setEngineLogs((logs) =>
        prependEngineLog(logs, entry)
      );
      setEngineRuntimeStatus((status) => ({ ...status, running: false, error: message }));
    });

    refreshStatus();
    const startupRefreshTimers = [600, 1600, 3000].map((delay) => window.setTimeout(refreshStatus, delay));

    return () => {
      active = false;
      startupRefreshTimers.forEach((timer) => window.clearTimeout(timer));
      cleanupLog?.();
      cleanupError?.();
    };
  }, [uciTransport]);

  function finishMoveState(nextState: BoardState, fallbackMessage = "走法已执行") {
    if (nextState.gameOver) {
      setAiPlayStatus("idle");
      setStatusMessage(`游戏结束，${colorText(nextState.winner)}获胜`);
      return;
    }

    const baseMessage = nextState.inCheck[nextState.currentPlayer] ? `${colorText(nextState.currentPlayer)}被将军` : fallbackMessage;

    if (aiPlayEnabled && nextState.currentPlayer === aiSide) {
      if (aiPlayPaused) {
        setAiPlayStatus("paused");
        setStatusMessage(`${baseMessage}，AI已暂停`);
        return;
      }

      setStatusMessage(`${baseMessage}，Pikafish正在思考`);
      void startAiMove(nextState);
      return;
    }

    setAiPlayStatus(aiPlayEnabled && aiPlayPaused ? "paused" : "idle");
    setStatusMessage(baseMessage);
  }

  function cancelAiPlayThinking(nextStatus: AIPlayStatus = "idle") {
    aiPlayAbortController.current?.abort();
    aiPlayAbortController.current = null;
    liveAnalysisSession.current = null;
    setAiPlayStatus(nextStatus);
  }

  async function startAiMove(nextState: BoardState, forceEnabled = false, forceUnpaused = false) {
    if (!(forceEnabled || aiPlayEnabled) || (!forceUnpaused && aiPlayPaused) || nextState.currentPlayer !== aiSide || nextState.gameOver) {
      return;
    }

    if (activeAnalysisTaskId.current) {
      analysisQueue.cancelTask(activeAnalysisTaskId.current);
      activeAnalysisTaskId.current = null;
    }

    aiPlayAbortController.current?.abort();
    const abortController = new AbortController();
    aiPlayAbortController.current = abortController;
    liveAnalysisSession.current = createLiveAnalysisSession(nextState.fen);
    setAiPlayStatus("thinking");
    setEngineStatus("starting");
    setStatusMessage("Pikafish正在为黑方思考");

    try {
      await refreshEngineRuntimeStatus(uciTransport, setEngineRuntimeStatus);

      if (abortController.signal.aborted) {
        return;
      }

      setEngineStatus("calculating");
      const result = await aiEngineAdapter.analyze({
        fen: nextState.fen,
        depth: engineConfig.depth,
        moveTimeMs: engineConfig.moveTimeMs,
        threads: engineConfig.threads,
        hash: engineConfig.hash,
        multiPV: Math.max(1, engineConfig.multiPV),
        signal: abortController.signal
      });

      if (abortController.signal.aborted) {
        return;
      }

      setAiAnalysisResult(result);
      const moveNumber = boardState.history.length;
      const moveRecord = moveNumber > 0 ? boardState.history[moveNumber - 1] : null;
      if (moveRecord) {
        upsertMoveAnalysis(moveNumber, moveRecord, result);
      }
      setEngineStatus("completed");
      await refreshEngineRuntimeStatus(uciTransport, setEngineRuntimeStatus);

      if (currentFenRef.current !== nextState.fen) {
        setAiPlayStatus("idle");
        setStatusMessage("局面已变化，AI走法已取消");
        return;
      }

      const aiMove = result.bestMove ? parseUciMove(result.bestMove) : null;

      if (!aiMove) {
        setAiPlayStatus("error");
        setEngineStatus("error");
        setStatusMessage("Pikafish未返回可执行走法");
        return;
      }

      const moveResult = engine.makeMove(aiMove.from, aiMove.to);
      setBoardState(moveResult.state);
      setSelectedPosition(null);
      setLegalTargets([]);

      if (!moveResult.success) {
        setAiPlayStatus("error");
        setEngineStatus("error");
        setStatusMessage(moveResult.error ?? "Pikafish走法无法执行");
        return;
      }

      if (moveResult.record) {
        upsertMoveAnalysis(moveResult.state.history.length, moveResult.record, result);
      }

      setAiPlayStatus("idle");
      finishMoveState(moveResult.state, `Pikafish已走 ${result.bestMove}`);
    } catch (error) {
      if (abortController.signal.aborted) {
        return;
      }

      setAiPlayStatus("error");
      setEngineStatus("error");
      setStatusMessage(error instanceof Error ? error.message : "Pikafish自动落子失败");
    } finally {
      if (aiPlayAbortController.current === abortController) {
        aiPlayAbortController.current = null;
      }
      liveAnalysisSession.current = null;
    }
  }

  function handleToggleAiPlay() {
    const nextEnabled = !aiPlayEnabled;
    setAiPlayEnabled(nextEnabled);
    setAiPlayPaused(false);

    if (!nextEnabled) {
      cancelAiPlayThinking("idle");
      setStatusMessage("AI对弈模式已关闭");
      return;
    }

    setAiPlayStatus("idle");
    setStatusMessage("AI对弈模式已开启：玩家执红，Pikafish执黑");

    if (boardState.currentPlayer === aiSide && !boardState.gameOver) {
      void startAiMove(boardState, true, true);
    }
  }

  function handleNewGame() {
    cancelAiPlayThinking("idle");
    setAiPlayPaused(false);
    const nextState = engine.loadFEN(testAnalysisFen);
    setBoardState(nextState);
    setInitialFen(testAnalysisFen);
    setGameStartedAt(new Date().toISOString());
    setGameMoveAnalyses([]);
    setSelectedPosition(null);
    setLegalTargets([]);
    setAiAnalysisResult(null);
    setEngineStatus("idle");
    setStatusMessage(aiPlayEnabled ? "已开始新局，玩家执红先行" : "已开始新局");
  }

  function handleRestartGame() {
    cancelAiPlayThinking(aiPlayEnabled && aiPlayPaused ? "paused" : "idle");
    const nextState = engine.loadFEN(initialFen);
    setBoardState(nextState);
    setGameStartedAt(new Date().toISOString());
    setGameMoveAnalyses([]);
    setSelectedPosition(null);
    setLegalTargets([]);
    setAiAnalysisResult(null);
    setEngineStatus("idle");
    setStatusMessage("已重新开始当前棋局");

    if (aiPlayEnabled && !aiPlayPaused && nextState.currentPlayer === aiSide && !nextState.gameOver) {
      void startAiMove(nextState);
    }
  }

  function handlePauseAi() {
    setAiPlayPaused(true);
    cancelAiPlayThinking("paused");
    setStatusMessage("AI已暂停");
  }

  function handleStopAi() {
    setAiPlayPaused(true);
    cancelAiPlayThinking("paused");
    setEngineStatus("idle");
    setStatusMessage("已停止AI思考");
  }

  function handleResumeAi() {
    setAiPlayPaused(false);
    setAiPlayStatus("idle");
    setStatusMessage("AI已继续");

    if (aiPlayEnabled && boardState.currentPlayer === aiSide && !boardState.gameOver) {
      void startAiMove(boardState, true, true);
    }
  }

  function handleAiPlayConfigChange(nextConfig: typeof engineConfig) {
    const normalizedSettings = saveAISettings(normalizeAISettings(nextConfig));
    setEngineConfig(normalizedSettings);
    setStatusMessage("AI对弈参数已保存");
  }

  function upsertMoveAnalysis(moveNumber: number, moveRecord: MoveRecord, analysis: EngineAnalysisResult) {
    if (moveNumber <= 0) {
      return;
    }

    const nextAnalysis = createGameMoveAnalysis({
      moveNumber,
      moveNotation: moveRecordToNotation(moveRecord),
      fen: analysis.fen || moveRecord.fenBefore || boardState.fen,
      analysis
    });

    setGameMoveAnalyses((current) => [
      ...current.filter((item) => item.moveNumber !== moveNumber),
      nextAnalysis
    ].sort((left, right) => left.moveNumber - right.moveNumber));
  }

  function trimMoveAnalyses(moveCount: number) {
    setGameMoveAnalyses((current) => current.filter((item) => item.moveNumber <= moveCount));
  }

  function handlePointClick(position: Position, piece: Piece | null) {
    if (aiPlayEnabled && boardState.currentPlayer === aiSide) {
      setStatusMessage(aiPlayPaused ? "AI已暂停，点击继续AI后由Pikafish行棋" : "等待Pikafish思考");
      return;
    }

    if (selectedPosition && isLegalTarget(position, legalTargets)) {
      const result = engine.makeMove(selectedPosition, position);
      setBoardState(result.state);
      setSelectedPosition(null);
      setLegalTargets([]);

      if (!result.success) {
        setStatusMessage(result.error ?? "非法移动");
        return;
      }

      finishMoveState(result.state);
      return;
    }

    if (selectedPosition && (!piece || piece.color !== boardState.currentPlayer)) {
      const result = engine.makeMove(selectedPosition, position);
      setBoardState(result.state);
      setSelectedPosition(null);
      setLegalTargets([]);

      if (!result.success) {
        setStatusMessage("非法移动");
        return;
      }

      finishMoveState(result.state);
      return;
    }

    if (!piece) {
      setSelectedPosition(null);
      setLegalTargets([]);
      setStatusMessage("请选择当前方棋子");
      return;
    }

    if (piece.color !== boardState.currentPlayer) {
      setStatusMessage(`当前轮到${boardState.currentPlayer === "red" ? "红方" : "黑方"}行棋`);
      return;
    }

    const moves = engine.getLegalMoves(position);
    setSelectedPosition(position);
    setLegalTargets(moves.map((move) => move.to));
    setStatusMessage(moves.length > 0 ? `已选中 ${pieceDisplayName(piece)}，可走 ${moves.length} 步` : "该棋子暂无合法走法");
  }

  function handleUndo() {
    cancelAiPlayThinking(aiPlayEnabled && aiPlayPaused ? "paused" : "idle");
    let result = engine.undoMove();

    if (result.success && aiPlayEnabled && result.state.currentPlayer === aiSide) {
      const secondUndo = engine.undoMove();
      result = secondUndo.success ? secondUndo : result;
    }

    setBoardState(result.state);
    setSelectedPosition(null);
    setLegalTargets([]);
    trimMoveAnalyses(result.state.history.length);
    setStatusMessage(result.success ? "已撤销上一步" : result.error ?? "没有可撤销的棋步");
  }

  async function startAnalysis(depthOverride?: number, fenOverride?: string) {
    if (activeAnalysisTaskId.current) {
      analysisQueue.cancelTask(activeAnalysisTaskId.current);
      activeAnalysisTaskId.current = null;
    }

    const targetFen = fenOverride ?? boardState.fen;
    liveAnalysisSession.current = createLiveAnalysisSession(targetFen);
    setEngineStatus("starting");
    setStatusMessage("Pikafish分析任务已加入队列");
    await refreshEngineRuntimeStatus(uciTransport, setEngineRuntimeStatus);

    const task = analysisQueue.addTask({
      fen: targetFen,
      depth: depthOverride ?? engineConfig.depth,
      moveTimeMs: engineConfig.moveTimeMs,
      threads: engineConfig.threads,
      hash: engineConfig.hash,
      multiPV: engineConfig.multiPV
    });
    activeAnalysisTaskId.current = task.id;

    setEngineStatus("calculating");
    void analysisQueue.processQueue();

    try {
      const result = await task.promise;
      if (activeAnalysisTaskId.current !== task.id) {
        return;
      }

      setAiAnalysisResult(result);
      setEngineStatus("completed");
      await refreshEngineRuntimeStatus(uciTransport, setEngineRuntimeStatus);
      setStatusMessage(`Pikafish分析完成：${result.bestMove ?? "暂无最佳走法"}`);
    } catch (error) {
      if (activeAnalysisTaskId.current !== task.id) {
        return;
      }

      setEngineStatus(error instanceof Error && error.message === "分析任务已取消" ? "idle" : "error");
      await refreshEngineRuntimeStatus(uciTransport, setEngineRuntimeStatus);
      setStatusMessage(error instanceof Error ? error.message : "Pikafish分析失败");
    } finally {
      if (activeAnalysisTaskId.current === task.id) {
        activeAnalysisTaskId.current = null;
      }
      liveAnalysisSession.current = null;
    }
  }

  function handleStartAnalysis() {
    void startAnalysis();
  }

  async function handleStartEngine() {
    setEngineStatus("starting");
    setStatusMessage("正在启动Pikafish引擎");

    try {
      await aiEngineAdapter.start();
      setEngineStatus("idle");
      setStatusMessage("Pikafish引擎已启动");
    } catch (error) {
      setEngineStatus("error");
      setStatusMessage(error instanceof Error ? error.message : "Pikafish引擎启动失败");
    } finally {
      await refreshEngineRuntimeStatus(uciTransport, setEngineRuntimeStatus);
    }
  }

  async function handleStopAnalysis() {
    const cancelled = activeAnalysisTaskId.current ? analysisQueue.cancelTask(activeAnalysisTaskId.current) : false;
    activeAnalysisTaskId.current = null;
    liveAnalysisSession.current = null;

    try {
      await aiEngineAdapter.stop();
      setEngineStatus("idle");
      setStatusMessage(cancelled ? "已停止当前AI分析" : "Pikafish引擎已停止");
    } catch (error) {
      setEngineStatus("error");
      setStatusMessage(error instanceof Error ? error.message : "停止Pikafish失败");
    } finally {
      await refreshEngineRuntimeStatus(uciTransport, setEngineRuntimeStatus);
    }
  }

  function handleTestAnalysis() {
    void startAnalysis(10);
  }

  async function handleRestartAnalysis() {
    await handleStopAnalysis();
    void startAnalysis();
  }

  function loadTestPosition(): string {
    cancelAiPlayThinking("idle");
    const state = engine.loadFEN(testAnalysisFen);
    setBoardState(state);
    setInitialFen(testAnalysisFen);
    setGameStartedAt(new Date().toISOString());
    setGameMoveAnalyses([]);
    setSelectedPosition(null);
    setLegalTargets([]);
    setAiAnalysisResult(null);
    return state.fen;
  }

  function handleRunTestPosition() {
    const fen = loadTestPosition();
    setActivePage("engine-test");
    void startAnalysis(10, fen);
  }

  async function handleInstallEngine() {
    try {
      const status = await uciTransport.installEngine?.();
      if (status) {
        setEngineRuntimeStatus(status);
        setStatusMessage(status.message ?? "AI引擎安装完成");
        if (status.installed) {
          await handleStartEngine();
        }
      }
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "AI引擎安装失败");
    }
  }

  async function handleUpdateEngine() {
    try {
      const status = await uciTransport.updateEngine?.();
      if (status) {
        setEngineRuntimeStatus(status);
        setStatusMessage(status.message ?? "AI引擎更新完成");
        if (status.installed) {
          await handleStartEngine();
        }
      }
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "AI引擎更新失败");
    }
  }

  async function handleVerifyEngine() {
    try {
      const status = await uciTransport.verifyEngine?.();
      if (status) {
        setEngineVerificationStatus(status);
        setEngineRuntimeStatus((current) => ({ ...current, ...status }));
        setStatusMessage(status.message ?? "AI引擎验证完成");
      }
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "AI引擎验证失败");
    }
  }

  async function handleRefreshEngineStatus() {
    const status = await refreshEngineRuntimeStatus(uciTransport, setEngineRuntimeStatus);
    if (status?.installed && !status.running) {
      await handleStartEngine();
      return;
    }

    setStatusMessage("AI引擎状态已刷新");
  }

  function handleSaveGame() {
    const game = createGameRecord({
      redPlayerName: "红方",
      blackPlayerName: "黑方",
      startedAt: gameStartedAt,
      playerSide,
      aiLevel: {
        label: resolveDifficultyLabel(engineConfig.depth),
        depth: engineConfig.depth,
        moveTimeMs: engineConfig.moveTimeMs,
        threads: engineConfig.threads,
        hash: engineConfig.hash,
        multiPV: engineConfig.multiPV
      },
      engineVersion: engineRuntimeStatus.version || "Pikafish",
      initialFen,
      currentFen: boardState.fen,
      moves: boardState.history,
      moveAnalyses: gameMoveAnalyses,
      result: getGameResult(boardState),
      note: "前端本地棋谱"
    });

    gameRepository.saveGame(game);
    setSavedGamesVersion((version) => version + 1);
    setStatusMessage(`已保存棋谱：${formatGameTitle(game)}`);
  }

  function handleLoadLatestGame() {
    const latestGame = gameRepository.listGames()[0];

    if (!latestGame) {
      setStatusMessage("暂无可加载棋谱");
      return;
    }

    restoreGame(latestGame);
  }

  function handleLoadLibraryGame(game: GameRecord) {
    if (restoreGame(game)) {
      setActivePage("analysis");
    }
  }

  function handleDeleteGame(game: GameRecord) {
    gameRepository.deleteGame(game.id);
    setSavedGamesVersion((version) => version + 1);
    setStatusMessage(`已删除棋谱：${formatGameTitle(game)}`);
  }

  function handleExportGame(game: GameRecord, format: GameExportFormat = "json") {
    try {
      downloadGameExport(game, format);
      setStatusMessage(`已导出${format.toUpperCase()}棋谱：${formatGameTitle(game)}`);
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "棋谱导出失败");
    }
  }

  function handleOpenHistoryReview(game: GameRecord) {
    setActiveReviewGameId(game.id);
    setActivePage("review");
    const session = reviewRepository.loadReviewSession(game.id);

    if (hasCompleteProfessionalReview(game, session)) {
      setStatusMessage(`已载入AI复盘：${formatGameTitle(game)}`);
      return;
    }

    if (batchStatus === "running" || batchStatus === "paused") {
      setStatusMessage("已有棋局正在复盘，请完成或取消当前任务后继续");
      return;
    }

    setStatusMessage(`正在自动复盘：${formatGameTitle(game)}`);
    void analyzeAndSaveReview(game);
  }

  function restoreGame(game: GameRecord): boolean {
    try {
      cancelAiPlayThinking(aiPlayEnabled && aiPlayPaused ? "paused" : "idle");
      const restoredState = engine.replayMoves(game.initialFen, game.moves);
      setBoardState(restoredState);
      setInitialFen(game.initialFen);
      setGameStartedAt(game.startedAt ?? game.createdAt);
      setGameMoveAnalyses(game.moveAnalyses ?? []);
      setSelectedPosition(null);
      setLegalTargets([]);
      setAiAnalysisResult(null);
      setStatusMessage(`已加载棋谱：${formatGameTitle(game)}`);
      return true;
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "棋谱加载失败");
      return false;
    }
  }

  function handleAnalyzeOpenings() {
    if (savedGames.length === 0) {
      setStatusMessage("暂无棋谱可生成开局库");
      return;
    }

    const existingOpenings = new Map(openingRepository.listOpenings().map((opening) => [opening.id, opening]));
    const generatedOpenings = OpeningAnalyzer.analyzeGames(savedGames);

    generatedOpenings.forEach((opening) => {
      const existingOpening = existingOpenings.get(opening.id);
      openingRepository.saveOpening({
        ...opening,
        isFavorite: existingOpening?.isFavorite ?? opening.isFavorite
      });
    });

    setSavedOpeningsVersion((version) => version + 1);
    setStatusMessage(`已生成开局库：${generatedOpenings.length} 个开局`);
  }

  function handleFavoriteOpening(openingId: string, nextFavorite: boolean) {
    const updatedOpening = openingRepository.favoriteOpening(openingId, nextFavorite);
    setSavedOpeningsVersion((version) => version + 1);
    setStatusMessage(updatedOpening ? `${nextFavorite ? "已收藏" : "已取消收藏"}：${updatedOpening.name}` : "开局不存在");
  }

  function handleDeleteOpening(openingId: string) {
    openingRepository.deleteOpening(openingId);
    setSavedOpeningsVersion((version) => version + 1);
    setStatusMessage("已删除开局");
  }

  function handleGenerateTrainingTasks() {
    const openingSources = savedOpenings.length > 0 ? savedOpenings : OpeningAnalyzer.analyzeGames(savedGames);
    const generatedTasks = TrainingGenerator.generateTasks({
      openings: openingSources,
      games: savedGames,
      reviews: savedReviews
    });

    if (generatedTasks.length === 0) {
      setStatusMessage("暂无棋谱或开局可生成训练");
      return;
    }

    generatedTasks.forEach((task) => trainingRepository.saveTask(task));
    setSavedTrainingVersion((version) => version + 1);
    setStatusMessage(`已生成训练任务：${generatedTasks.length} 题`);
  }

  function handleCompleteTrainingTask(taskId: string, isCorrect: boolean) {
    const updatedTask = trainingRepository.completeTask(taskId, isCorrect);
    if (updatedTask) {
      trainingProgressRepository.recordAttempt(updatedTask, isCorrect);
      setTrainingProgressVersion((version) => version + 1);
    }
    setSavedTrainingVersion((version) => version + 1);
    setStatusMessage(updatedTask ? `${isCorrect ? "回答正确" : "已记录错题"}：${updatedTask.title}` : "训练任务不存在");
  }

  function handleGenerateMistakeTrainingTasks() {
    const generatedTasks = TrainingGenerator.generateFromReviews(savedReviews);

    if (generatedTasks.length === 0) {
      setStatusMessage("暂无复盘错误可生成专项训练");
      return;
    }

    generatedTasks.forEach((task) => trainingRepository.saveTask(task));
    setSavedTrainingVersion((version) => version + 1);
    setStatusMessage(`已生成职业错题训练：${generatedTasks.length} 题`);
  }

  function handleStartCurrentReview() {
    if (boardState.history.length === 0) {
      setStatusMessage("当前棋局暂无可复盘棋步");
      return;
    }

    const game = createGameRecord({
      redPlayerName: "红方",
      blackPlayerName: "黑方",
      initialFen,
      currentFen: boardState.fen,
      moves: boardState.history,
      result: getGameResult(boardState),
      note: "AI复盘临时棋谱"
    });

    gameRepository.saveGame(game);
    setSavedGamesVersion((version) => version + 1);
    void analyzeAndSaveReview(game);
  }

  function handleAnalyzeSavedGameReview(game: GameRecord) {
    void analyzeAndSaveReview(game);
  }

  async function analyzeAndSaveReview(game: GameRecord) {
    setStatusMessage("AI复盘分析中");
    setBatchStatus("running");
    setBatchProgress(null);
    setActiveReviewGameId(game.id);

    try {
      const reviews = await batchAnalysis.start(
        game,
        {
          depth: engineConfig.depth,
          moveTimeMs: engineConfig.moveTimeMs,
          threads: engineConfig.threads,
          hash: engineConfig.hash,
          multiPV: engineConfig.multiPV
        },
        (progress) => {
          setBatchProgress(progress);
          setBatchStatus(progress.status);
        }
      );

      if (reviews.length === 0) {
        setStatusMessage(batchAnalysis.getStatus() === "cancelled" ? "AI复盘已取消" : "该棋谱暂无可复盘棋步");
        return;
      }

      const analysis = reviewsToGameAnalysis(reviews);
      const analyzedGame = gameRepository.saveGameAnalysis(game.id, analysis) ?? {
        ...game,
        analysis
      };
      reviewRepository.saveReviewSession(analyzedGame, reviews, {
        engineName: "Pikafish",
        depth: engineConfig.depth
      });
      setSavedGamesVersion((version) => version + 1);
      setSavedReviewsVersion((version) => version + 1);
      setActiveReviewGameId(game.id);
      setActivePage("review");
      setBatchStatus(batchAnalysis.getStatus());
      setStatusMessage(`已完成复盘：${formatGameTitle(game)}，共 ${reviews.length} 步`);
    } catch (error) {
      const fallbackReviews = reviewEngine.analyzeGame(game);
      reviewRepository.saveReviewSession(game, fallbackReviews, {
        engineName: "规则模拟",
        depth: null
      });
      setSavedReviewsVersion((version) => version + 1);
      setActiveReviewGameId(game.id);
      setActivePage("review");
      setBatchStatus("failed");
      setStatusMessage(error instanceof Error ? `AI复盘失败，已使用规则复盘：${error.message}` : "AI复盘失败，已使用规则复盘");
    }
  }

  function handleDeleteReviewSession(session: ReviewSession) {
    reviewRepository.deleteReviewSession(session.id);
    setSavedReviewsVersion((version) => version + 1);
    setStatusMessage(`已删除复盘记录：${formatGameTitle(session.game)}`);
  }

  function handleExportReviewSession(session: ReviewSession, format: ReviewExportFormat) {
    try {
      downloadReviewExport(session, format);
      setStatusMessage(format === "pdf" ? `已打开打印PDF报告：${formatGameTitle(session.game)}` : `已导出${format.toUpperCase()}复盘报告：${formatGameTitle(session.game)}`);
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "复盘报告导出失败");
    }
  }

  function handleOpenReviewFromReport(gameId: string) {
    setActiveReviewGameId(gameId);
    setActivePage("review");
    setStatusMessage("已跳转到AI复盘中心");
  }

  return (
    <div className="app-shell">
      <Sidebar activePage={activePage} onPageChange={setActivePage} />

      <main className="main-layout">
        <header className="top-bar">
          <div>
            <span className="eyebrow">专业中国象棋AI分析工具</span>
            <h1>{getPageTitle(activePage)}</h1>
          </div>
          <div className="top-actions">
            <button type="button" onClick={handleStartAnalysis}>
              开始分析
            </button>
            <button type="button" onClick={handleUndo}>
              撤销
            </button>
          </div>
        </header>

        {activePage === "home" || activePage === "analysis" ? (
          <section className="analysis-workspace">
            <div className="center-column">
              <section className="board-card">
                <div className="board-card-header">
                  <div>
                    <span className="eyebrow">当前棋局</span>
                    <h2>中炮对屏风马 · 模拟对局</h2>
                  </div>
                  <span className={`move-pill ${aiPlayStatus === "thinking" ? "thinking" : ""}`}>{boardThinkingText}</span>
                </div>
                <ChessBoard
                  board={boardState.board}
                  currentPlayer={boardState.currentPlayer}
                  legalMoves={legalTargets}
                  recommendedMove={aiRecommendedMove}
                  isAiThinking={aiPlayStatus === "thinking"}
                  selectedPosition={selectedPosition}
                  lastMove={lastMove}
                  onPointClick={handlePointClick}
                />
              </section>

              <MoveList
                records={boardState.history}
                onUndo={handleUndo}
                onSaveGame={handleSaveGame}
                onLoadGame={handleLoadLatestGame}
                canLoadGame={savedGames.length > 0}
              />
            </div>

            <div className="right-column">
              <AIAnalysis analysis={analysisState} onStartReview={handleStartCurrentReview} />
              <AIPlayPanel
                enabled={aiPlayEnabled}
                status={aiPlayStatus}
                currentPlayer={boardState.currentPlayer}
                playerSide={playerSide}
                aiSide={aiSide}
                config={engineConfig}
                latestAnalysis={activeAiAnalysis}
                onToggle={handleToggleAiPlay}
                onNewGame={handleNewGame}
                onRestartGame={handleRestartGame}
                onSaveGame={handleSaveGame}
                onLoadGame={handleLoadLatestGame}
                onUndo={handleUndo}
                onPause={handlePauseAi}
                onResume={handleResumeAi}
                onStopAi={handleStopAi}
                canLoadGame={savedGames.length > 0}
                onConfigChange={handleAiPlayConfigChange}
              />
              <AIEnginePanel
                runtimeStatus={engineRuntimeStatus}
                analysisStatus={engineStatus}
                config={engineConfig}
                latestAnalysis={activeAiAnalysis ?? aiAnalysisResult}
                logs={engineLogs}
                onStart={() => void handleStartEngine()}
                onStop={() => void handleStopAnalysis()}
                onTestAnalysis={handleTestAnalysis}
                onRestartAnalysis={() => void handleRestartAnalysis()}
              />
              <section className="panel coach-summary">
                <span className="eyebrow">当前步说明</span>
                <p>{currentSummary}</p>
              </section>
            </div>
          </section>
        ) : activePage === "library" ? (
          <GameLibrary
            games={savedGames}
            onLoadGame={handleLoadLibraryGame}
            onDeleteGame={handleDeleteGame}
            onExportGame={handleExportGame}
          />
        ) : activePage === "history" ? (
          <HistoryGamesPage
            games={savedGames}
            onContinueGame={handleLoadLibraryGame}
            onOpenReview={handleOpenHistoryReview}
            onDeleteGame={handleDeleteGame}
            onExportGame={handleExportGame}
          />
        ) : activePage === "review" ? (
          <ReviewCenter
            games={savedGames}
            reviews={savedReviews}
            sessions={savedReviewSessions}
            activeGameId={activeReviewGameId}
            onSelectGame={setActiveReviewGameId}
            onAnalyzeGame={handleAnalyzeSavedGameReview}
            onDeleteSession={handleDeleteReviewSession}
            onExportSession={handleExportReviewSession}
            batchProgress={batchProgress}
            batchStatus={batchStatus}
            onPauseBatch={() => {
              batchAnalysis.pause();
              setBatchStatus("paused");
              setStatusMessage("AI复盘已暂停");
            }}
            onResumeBatch={() => {
              batchAnalysis.resume();
              setBatchStatus("running");
              setStatusMessage("AI复盘继续");
            }}
            onCancelBatch={() => {
              batchAnalysis.cancel();
              setBatchStatus("cancelled");
              setStatusMessage("AI复盘取消中");
            }}
          />
        ) : activePage === "review-report" ? (
          <ReviewReport
            sessions={savedReviewSessions}
            activeGameId={activeReviewGameId}
            onSelectGame={setActiveReviewGameId}
            onOpenReview={handleOpenReviewFromReport}
            onExportSession={handleExportReviewSession}
          />
        ) : activePage === "openings" ? (
          <OpeningLibrary
            openings={savedOpenings}
            gameCount={savedGames.length}
            onAnalyzeGames={handleAnalyzeOpenings}
            onFavoriteOpening={(opening) => handleFavoriteOpening(opening.id, !opening.isFavorite)}
            onDeleteOpening={(opening) => handleDeleteOpening(opening.id)}
          />
        ) : activePage === "training" ? (
          <TrainingCenter
            tasks={savedTrainingTasks}
            statistics={trainingStatistics}
            sourceCounts={{ games: savedGames.length, openings: savedOpenings.length }}
            onGenerateTasks={handleGenerateTrainingTasks}
            onCompleteTask={(task, isCorrect) => handleCompleteTrainingTask(task.id, isCorrect)}
          />
        ) : activePage === "career-training" ? (
          <CareerTrainingCenter
            tasks={savedTrainingTasks}
            mistakes={mistakeRecords}
            progress={trainingProgress}
            coachReport={coachReport}
            playerProfile={playerProfile}
            playerRating={playerRating}
            errorTrend={errorTrend}
            sevenDayPlan={sevenDayTrainingPlan}
            thirtyDayPlan={thirtyDayTrainingPlan}
            reviewCount={savedReviews.length}
            onGenerateMistakeTraining={handleGenerateMistakeTrainingTasks}
            onSubmitTraining={(task, isCorrect) => handleCompleteTrainingTask(task.id, isCorrect)}
          />
        ) : activePage === "engine-setup" ? (
          <EngineSetupPage
            runtimeStatus={engineRuntimeStatus}
            verificationStatus={engineVerificationStatus}
            onInstall={() => void handleInstallEngine()}
            onUpdate={() => void handleUpdateEngine()}
            onVerify={() => void handleVerifyEngine()}
            onTestRun={handleRunTestPosition}
            onRefresh={() => void handleRefreshEngineStatus()}
          />
        ) : activePage === "engine-test" ? (
          <AITestPage
            testFen={testAnalysisFen}
            runtimeStatus={engineRuntimeStatus}
            config={engineConfig}
            analysis={analysisState}
            onRunTestPosition={handleRunTestPosition}
            onStopAnalysis={() => void handleStopAnalysis()}
          />
        ) : activePage === "settings" ? (
          <AISettings
            settings={engineConfig}
            onChange={(settings) => {
              setEngineConfig(settings);
              setStatusMessage("AI参数已保存");
            }}
          />
        ) : (
          <PlaceholderPage page={activePage} onFeedback={setStatusMessage} />
        )}
      </main>

      <StatusBar
        message={statusMessage}
        currentMoveText={currentMoveText}
        engineStatusText={formatStatusBarEngineState(engineRuntimeStatus)}
      />
    </div>
  );
}

function formatStatusBarEngineState(status: EngineRuntimeStatus): string {
  if (!status.installed) {
    return "AI引擎未安装";
  }

  return status.running ? "Pikafish运行中" : "Pikafish已安装";
}

function getGameResult(boardState: BoardState): GameRecord["result"] {
  if (!boardState.gameOver) {
    return "ongoing";
  }

  if (boardState.winner === "red") {
    return "red-win";
  }

  if (boardState.winner === "black") {
    return "black-win";
  }

  return "draw";
}

function formatGameTitle(game: GameRecord): string {
  return `${game.redPlayerName} 对 ${game.blackPlayerName} · ${game.moves.length}步`;
}

function hasCompleteProfessionalReview(game: GameRecord, session: ReviewSession | null): boolean {
  if (game.moves.length === 0) {
    return true;
  }

  return Boolean(
    session
    && session.analysisSummary.engineName === "Pikafish"
    && session.reviews.length === game.moves.length
    && game.analysis?.length === game.moves.length
  );
}

function isLegalTarget(position: Position, legalTargets: Position[]): boolean {
  return legalTargets.some((target) => target.x === position.x && target.y === position.y);
}

function colorText(color: Color | null | undefined): string {
  if (color === "red") {
    return "红方";
  }

  if (color === "black") {
    return "黑方";
  }

  return "双方";
}

function resolveDifficultyLabel(depth: number): string {
  return engineDifficultyPresets.find((preset) => preset.depth === depth)?.label ?? `自定义D${depth}`;
}

async function refreshEngineRuntimeStatus(
  transport: ReturnType<typeof createRendererUciTransport>,
  setStatus: (status: EngineRuntimeStatus | ((status: EngineRuntimeStatus) => EngineRuntimeStatus)) => void
): Promise<EngineRuntimeStatus | null> {
  if (!transport.queryStatus) {
    return null;
  }

  try {
    const status = await transport.queryStatus();
    setStatus(status);
    return status;
  } catch {
    setStatus((currentStatus) => ({ ...currentStatus, running: false }));
    return null;
  }
}

function prependEngineLog(logs: EngineLogEntry[], entry: EngineLogEntry): EngineLogEntry[] {
  return [entry, ...logs].slice(0, 28);
}

function updateRuntimeStatusFromLog(status: EngineRuntimeStatus, entry: EngineLogEntry): EngineRuntimeStatus {
  if (entry.direction === "status") {
    const running = entry.message === "running";
    return {
      ...status,
      installed: running ? true : status.installed,
      available: running ? true : status.available,
      fileValid: running ? true : status.fileValid,
      running,
      error: running ? undefined : status.error
    };
  }

  if (entry.direction === "receive" && entry.message.toLowerCase().startsWith("id name ")) {
    return {
      ...status,
      installed: true,
      available: true,
      fileValid: true,
      running: true,
      version: entry.message.slice("id name ".length),
      error: undefined
    };
  }

  return status;
}

function updateLiveAnalysisFromLog(
  entry: EngineLogEntry,
  session: LiveAnalysisSession | null,
  setResult: (result: EngineAnalysisResult) => void
): void {
  if (!session || entry.direction !== "receive") {
    return;
  }

  const result = applyUciLineToLiveAnalysis(session, entry.message);

  if (result) {
    setResult(result);
  }
}

function PlaceholderPage({
  page,
  onFeedback
}: {
  page: PageKey;
  onFeedback: (message: string) => void;
}) {
  const cards: Record<PageKey, Array<[string, string]>> = {
    home: [],
    analysis: [],
    "engine-setup": [],
    "engine-test": [],
    review: [],
    "review-report": [],
    library: [
      ["棋谱搜索", "按棋手、开局、赛事和标签筛选棋谱。"],
      ["导入导出", "预留 PGN/XQF/CBL 等格式入口。"],
      ["收藏分类", "管理常用棋谱和训练素材。"]
    ],
    history: [],
    openings: [
      ["开局统计", "从已有棋谱提取前 10 步变化和出现次数。"],
      ["胜率分析", "按棋谱结果统计开局红方得分率。"],
      ["收藏开局", "保留重点研究变化供训练使用。"]
    ],
    training: [],
    "career-training": [],
    settings: [
      ["棋盘显示", "坐标、动画、木质主题配置。"],
      ["分析设置", "预留深度、线程数、PV数量设置。"],
      ["快捷键", "为职业用户预留高频操作键位。"]
    ]
  };

  return (
    <section className="placeholder-grid">
      {cards[page].map(([title, description]) => (
        <button key={title} type="button" className="feature-card" onClick={() => onFeedback(`已打开：${title}`)}>
          <strong>{title}</strong>
          <span>{description}</span>
        </button>
      ))}
    </section>
  );
}

function getPageTitle(page: PageKey) {
  const titles: Record<PageKey, string> = {
    home: "核心分析工作台",
    analysis: "AI棋谱分析",
    "engine-setup": "AI引擎设置",
    "engine-test": "AI测试",
    review: "AI复盘中心",
    "review-report": "专业复盘报告",
    library: "棋谱库",
    history: "历史棋局",
    openings: "开局库",
    training: "AI训练中心",
    "career-training": "职业训练中心",
    settings: "设置"
  };

  return titles[page];
}
