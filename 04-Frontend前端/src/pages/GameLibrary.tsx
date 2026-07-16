import { useMemo, useState, type MouseEvent } from "react";
import type { GameRecord, GameResult } from "../game/GameRecord";

export interface GameLibraryFilters {
  redPlayerName: string;
  blackPlayerName: string;
  createdDate: string;
}

interface GameLibraryProps {
  games: GameRecord[];
  onLoadGame: (game: GameRecord) => void;
  onDeleteGame: (game: GameRecord) => void;
  onExportGame: (game: GameRecord) => void;
}

const emptyFilters: GameLibraryFilters = {
  redPlayerName: "",
  blackPlayerName: "",
  createdDate: ""
};

export function GameLibrary({ games, onLoadGame, onDeleteGame, onExportGame }: GameLibraryProps) {
  const [filters, setFilters] = useState<GameLibraryFilters>(emptyFilters);
  const filteredGames = useMemo(() => filterGameRecords(games, filters), [games, filters]);

  return (
    <section className="game-library">
      <div className="library-toolbar panel">
        <div>
          <span className="eyebrow">棋谱数据库</span>
          <h2>本地棋谱库</h2>
        </div>
        <div className="library-filters" aria-label="棋谱搜索">
          <label>
            <span>红方</span>
            <input
              type="search"
              value={filters.redPlayerName}
              onChange={(event) => setFilters((current) => ({ ...current, redPlayerName: event.target.value }))}
              placeholder="搜索红方"
            />
          </label>
          <label>
            <span>黑方</span>
            <input
              type="search"
              value={filters.blackPlayerName}
              onChange={(event) => setFilters((current) => ({ ...current, blackPlayerName: event.target.value }))}
              placeholder="搜索黑方"
            />
          </label>
          <label>
            <span>日期</span>
            <input
              type="date"
              value={filters.createdDate}
              onChange={(event) => setFilters((current) => ({ ...current, createdDate: event.target.value }))}
            />
          </label>
        </div>
      </div>

      <div className="game-library-table panel">
        <div className="game-library-head">
          <span>日期</span>
          <span>红方</span>
          <span>黑方</span>
          <span>结果</span>
          <span>步数</span>
          <span>当前FEN</span>
          <span>操作</span>
        </div>

        {filteredGames.length === 0 ? (
          <div className="library-empty">暂无匹配棋谱。保存当前棋局后，可在这里检索、恢复和导出。</div>
        ) : (
          filteredGames.map((game) => (
            <div
              key={game.id}
              className="game-library-row"
              role="button"
              tabIndex={0}
              onClick={() => onLoadGame(game)}
              onKeyDown={(event) => {
                if (event.currentTarget === event.target && event.key === "Enter") {
                  onLoadGame(game);
                }
              }}
            >
              <span>{formatGameDate(game.createdAt)}</span>
              <strong>{game.redPlayerName}</strong>
              <strong>{game.blackPlayerName}</strong>
              <span>{gameResultLabel(game.result)}</span>
              <span>{game.moves.length}</span>
              <code title={game.currentFen}>{game.currentFen}</code>
              <span className="library-action-group">
                <button
                  type="button"
                  aria-label={`加载棋谱 ${game.redPlayerName} 对 ${game.blackPlayerName}`}
                  onClick={(event) => handleActionClick(event, () => onLoadGame(game))}
                >
                  加载
                </button>
                <button
                  type="button"
                  aria-label={`删除棋谱 ${game.redPlayerName} 对 ${game.blackPlayerName}`}
                  onClick={(event) => handleActionClick(event, () => onDeleteGame(game))}
                >
                  删除
                </button>
                <button
                  type="button"
                  aria-label={`导出棋谱 ${game.redPlayerName} 对 ${game.blackPlayerName}`}
                  onClick={(event) => handleActionClick(event, () => onExportGame(game))}
                >
                  导出
                </button>
              </span>
            </div>
          ))
        )}
      </div>
    </section>
  );
}

export function filterGameRecords(games: GameRecord[], filters: GameLibraryFilters): GameRecord[] {
  const redQuery = normalizeFilter(filters.redPlayerName);
  const blackQuery = normalizeFilter(filters.blackPlayerName);

  return games.filter((game) => {
    const matchesRed = !redQuery || normalizeFilter(game.redPlayerName).includes(redQuery);
    const matchesBlack = !blackQuery || normalizeFilter(game.blackPlayerName).includes(blackQuery);
    const matchesDate = !filters.createdDate || game.createdAt.startsWith(filters.createdDate);

    return matchesRed && matchesBlack && matchesDate;
  });
}

export function gameResultLabel(result: GameResult): string {
  const labels: Record<GameResult, string> = {
    ongoing: "进行中",
    "red-win": "红胜",
    "black-win": "黑胜",
    draw: "和棋"
  };

  return labels[result];
}

export function formatGameDate(createdAt: string): string {
  const date = new Date(createdAt);

  if (Number.isNaN(date.getTime())) {
    return createdAt;
  }

  return new Intl.DateTimeFormat("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  }).format(date);
}

function normalizeFilter(value: string): string {
  return value.trim().toLocaleLowerCase();
}

function handleActionClick(event: MouseEvent<HTMLButtonElement>, action: () => void): void {
  event.stopPropagation();
  action();
}
