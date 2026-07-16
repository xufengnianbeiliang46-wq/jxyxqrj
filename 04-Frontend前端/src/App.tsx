import { useEffect, useMemo, useState } from "react";
import { AIAnalysis } from "./components/AIAnalysis";
import { ChessBoard } from "./components/ChessBoard";
import { MoveList } from "./components/MoveList";
import { Sidebar } from "./components/Sidebar";
import { StatusBar } from "./components/StatusBar";
import { initialPieces, mockAnalysis, mockMoves } from "./data/mockData";
import type { PageKey } from "./types";

export default function App() {
  const [activePage, setActivePage] = useState<PageKey>("home");
  const [currentMoveIndex, setCurrentMoveIndex] = useState(0);
  const [statusMessage, setStatusMessage] = useState("就绪");

  const currentMove = mockMoves[currentMoveIndex];
  const currentMoveText = currentMove ? `${currentMove.index}. ${currentMove.notation}` : "初始局面";

  const currentSummary = useMemo(() => {
    if (!currentMove) {
      return "当前显示初始局面，等待选择棋步。";
    }

    return currentMove.comment;
  }, [currentMove]);

  useEffect(() => {
    if (statusMessage === "就绪") return;

    const timer = window.setTimeout(() => setStatusMessage("就绪"), 2200);
    return () => window.clearTimeout(timer);
  }, [statusMessage]);

  function handleMoveSelect(index: number) {
    setCurrentMoveIndex(index);
    setStatusMessage(`已跳转到：${mockMoves[index].notation}`);
  }

  function handlePrevious() {
    setCurrentMoveIndex((index) => Math.max(-1, index - 1));
    setStatusMessage("已回到上一步");
  }

  function handleNext() {
    setCurrentMoveIndex((index) => Math.min(mockMoves.length - 1, index + 1));
    setStatusMessage("已前进到下一步");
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
            <button type="button" onClick={() => setStatusMessage("已模拟开始分析")}>
              开始分析
            </button>
            <button type="button" onClick={() => setStatusMessage("已模拟保存棋谱")}>
              保存棋谱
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
                  <span className="move-pill">{currentMoveText}</span>
                </div>
                <ChessBoard
                  pieces={initialPieces}
                  moves={mockMoves}
                  currentMoveIndex={currentMoveIndex}
                  onFeedback={setStatusMessage}
                />
              </section>

              <MoveList
                moves={mockMoves}
                currentMoveIndex={currentMoveIndex}
                onMoveSelect={handleMoveSelect}
                onPrevious={handlePrevious}
                onNext={handleNext}
              />
            </div>

            <div className="right-column">
              <AIAnalysis analysis={mockAnalysis} />
              <section className="panel coach-summary">
                <span className="eyebrow">当前步说明</span>
                <p>{currentSummary}</p>
              </section>
            </div>
          </section>
        ) : (
          <PlaceholderPage page={activePage} onFeedback={setStatusMessage} />
        )}
      </main>

      <StatusBar message={statusMessage} currentMoveText={currentMoveText} />
    </div>
  );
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
    library: [
      ["棋谱搜索", "按棋手、开局、赛事和标签筛选棋谱。"],
      ["导入导出", "预留 PGN/XQF/CBL 等格式入口。"],
      ["收藏分类", "管理常用棋谱和训练素材。"]
    ],
    training: [
      ["AI陪练", "模拟不同棋力和风格的训练对手。"],
      ["复盘训练", "隐藏下一步，训练候选走法判断。"],
      ["错棋分析", "根据模拟评分识别关键失误。"]
    ],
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
    library: "棋谱库",
    training: "训练模式",
    settings: "设置"
  };

  return titles[page];
}
