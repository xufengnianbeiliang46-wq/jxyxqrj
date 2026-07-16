import { useMemo, useState, type MouseEvent } from "react";
import type { GameExportFormat } from "../game/GameExporter";
import type { GameRecord, GameResult } from "../game/GameRecord";

interface HistoryGamesPageProps {
  games: GameRecord[];
  onContinueGame: (game: GameRecord) => void;
  onOpenReview: (game: GameRecord) => void;
  onDeleteGame: (game: GameRecord) => void;
  onExportGame: (game: GameRecord, format: GameExportFormat) => void;
}

export function HistoryGamesPage({ games, onContinueGame, onOpenReview, onDeleteGame, onExportGame }: HistoryGamesPageProps) {
  const [query, setQuery] = useState("");
  const [resultFilter, setResultFilter] = useState<GameResult | "all">("all");
  const filteredGames = useMemo(() => filterHistoryGames(games, query, resultFilter), [games, query, resultFilter]);

  return (
    <section className="history-games-page">
      <div className="history-toolbar panel">
        <div>
          <span className="eyebrow">Professional Game Archive</span>
          <h2>历史棋局</h2>
          <p>保存完整对弈信息、AI等级、引擎版本、逐步评分、搜索深度和PV变化，支持继续未完成棋局与进入复盘。</p>
        </div>
        <div className="history-filters">
          <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜索棋手、引擎、备注" />
          <select value={resultFilter} onChange={(event) => setResultFilter(event.target.value as GameResult | "all")}>
            <option value="all">全部结果</option>
            <option value="ongoing">未完成</option>
            <option value="red-win">红胜</option>
            <option value="black-win">黑胜</option>
            <option value="draw">和棋</option>
          </select>
        </div>
      </div>

      <div className="history-game-grid">
        {filteredGames.length === 0 ? (
          <div className="library-empty panel">暂无匹配的历史棋局。保存当前对局后会出现在这里。</div>
        ) : (
          filteredGames.map((game) => (
            <article key={game.id} className="history-game-card panel">
              <div className="panel-header">
                <div>
                  <span className="eyebrow">{formatDate(game.startedAt ?? game.createdAt)}</span>
                  <h3>{game.redPlayerName} 对 {game.blackPlayerName}</h3>
                </div>
                <span className={`history-result ${game.result}`}>{resultLabel(game.result)}</span>
              </div>

              <div className="history-game-facts">
                <span>玩家执棋</span>
                <strong>{game.playerSide === "black" ? "黑方" : "红方"}</strong>
                <span>AI等级</span>
                <strong>{formatAiLevel(game)}</strong>
                <span>引擎版本</span>
                <strong title={game.engineVersion}>{game.engineVersion ?? "Pikafish"}</strong>
                <span>棋步</span>
                <strong>{game.moves.length}</strong>
                <span>AI评价</span>
                <strong>{game.moveAnalyses?.length ?? 0}</strong>
                <span>当前FEN</span>
                <code title={game.currentFen}>{game.currentFen}</code>
              </div>

              <div className="history-actions">
                <button type="button" onClick={() => onContinueGame(game)} disabled={game.result !== "ongoing"}>
                  继续对局
                </button>
                <button type="button" onClick={() => onOpenReview(game)}>
                  进入复盘
                </button>
                <button type="button" onClick={(event) => handleExportClick(event, () => onExportGame(game, "json"))}>
                  JSON
                </button>
                <button type="button" onClick={(event) => handleExportClick(event, () => onExportGame(game, "pgn"))}>
                  PGN
                </button>
                <button type="button" onClick={(event) => handleExportClick(event, () => onExportGame(game, "chinese"))}>
                  中文棋谱
                </button>
                <button type="button" className="danger" onClick={() => onDeleteGame(game)}>
                  删除
                </button>
              </div>
            </article>
          ))
        )}
      </div>
    </section>
  );
}

export function filterHistoryGames(games: GameRecord[], query: string, resultFilter: GameResult | "all"): GameRecord[] {
  const normalizedQuery = query.trim().toLocaleLowerCase();

  return games.filter((game) => {
    const matchesResult = resultFilter === "all" || game.result === resultFilter;
    const searchableText = [
      game.redPlayerName,
      game.blackPlayerName,
      game.engineVersion,
      game.note,
      game.aiLevel?.label
    ]
      .filter(Boolean)
      .join(" ")
      .toLocaleLowerCase();

    return matchesResult && (!normalizedQuery || searchableText.includes(normalizedQuery));
  });
}

function formatDate(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  }).format(date);
}

function resultLabel(result: GameResult): string {
  const labels: Record<GameResult, string> = {
    ongoing: "未完成",
    "red-win": "红胜",
    "black-win": "黑胜",
    draw: "和棋"
  };

  return labels[result];
}

function formatAiLevel(game: GameRecord): string {
  return game.aiLevel ? `${game.aiLevel.label} D${game.aiLevel.depth}` : "未记录";
}

function handleExportClick(event: MouseEvent<HTMLButtonElement>, action: () => void): void {
  event.stopPropagation();
  action();
}
