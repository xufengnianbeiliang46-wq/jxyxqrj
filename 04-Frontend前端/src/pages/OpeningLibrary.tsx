import { useEffect, useMemo, useState, type MouseEvent } from "react";
import type { OpeningRecord } from "../opening/OpeningBook";

interface OpeningLibraryProps {
  openings: OpeningRecord[];
  gameCount: number;
  onAnalyzeGames: () => void;
  onFavoriteOpening: (opening: OpeningRecord) => void;
  onDeleteOpening: (opening: OpeningRecord) => void;
}

export function OpeningLibrary({
  openings,
  gameCount,
  onAnalyzeGames,
  onFavoriteOpening,
  onDeleteOpening
}: OpeningLibraryProps) {
  const [query, setQuery] = useState("");
  const [selectedOpeningId, setSelectedOpeningId] = useState<string | null>(openings[0]?.id ?? null);
  const filteredOpenings = useMemo(() => filterOpeningRecords(openings, query), [openings, query]);
  const selectedOpening = filteredOpenings.find((opening) => opening.id === selectedOpeningId) ?? filteredOpenings[0] ?? null;

  useEffect(() => {
    if (!selectedOpeningId && filteredOpenings.length > 0) {
      setSelectedOpeningId(filteredOpenings[0].id);
    }
  }, [filteredOpenings, selectedOpeningId]);

  return (
    <section className="opening-library">
      <div className="opening-toolbar panel">
        <div>
          <span className="eyebrow">OpeningBook</span>
          <h2>中国象棋开局库</h2>
          <p>基于已保存棋谱自动统计前 10 步，形成可检索的专业开局资料。</p>
        </div>
        <div className="opening-toolbar-actions">
          <label>
            <span>搜索开局</span>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="按名称、走法、标签搜索"
            />
          </label>
          <button type="button" onClick={onAnalyzeGames} disabled={gameCount === 0}>
            从棋谱生成
          </button>
        </div>
      </div>

      <div className="opening-summary-grid">
        <div className="metric-card">
          <span>开局数量</span>
          <strong>{openings.length}</strong>
        </div>
        <div className="metric-card">
          <span>来源棋谱</span>
          <strong>{gameCount}</strong>
        </div>
        <div className="metric-card">
          <span>已收藏</span>
          <strong>{openings.filter((opening) => opening.isFavorite).length}</strong>
        </div>
      </div>

      <div className="opening-workspace">
        <div className="opening-table panel">
          <div className="opening-table-head">
            <span>开局名称</span>
            <span>走法</span>
            <span>出现次数</span>
            <span>胜率</span>
            <span>标签</span>
            <span>操作</span>
          </div>

          {filteredOpenings.length === 0 ? (
            <div className="library-empty">暂无匹配开局。先保存棋谱，再从棋谱生成开局库。</div>
          ) : (
            filteredOpenings.map((opening) => (
              <div
                key={opening.id}
                className={`opening-row ${selectedOpening?.id === opening.id ? "active" : ""}`}
                role="button"
                tabIndex={0}
                onClick={() => setSelectedOpeningId(opening.id)}
                onKeyDown={(event) => {
                  if (event.currentTarget === event.target && event.key === "Enter") {
                    setSelectedOpeningId(opening.id);
                  }
                }}
              >
                <strong>{opening.name}</strong>
                <span className="opening-line">{formatOpeningMoves(opening.moves)}</span>
                <span>{opening.usageCount}</span>
                <span>{formatWinRate(opening.winRate)}</span>
                <span className="tag-list">{opening.tags.map((tag) => <em key={tag}>{tag}</em>)}</span>
                <span className="library-action-group">
                  <button type="button" onClick={(event) => handleActionClick(event, () => setSelectedOpeningId(opening.id))}>
                    查看
                  </button>
                  <button type="button" onClick={(event) => handleActionClick(event, () => onFavoriteOpening(opening))}>
                    {opening.isFavorite ? "取消" : "收藏"}
                  </button>
                  <button type="button" onClick={(event) => handleActionClick(event, () => onDeleteOpening(opening))}>
                    删除
                  </button>
                </span>
              </div>
            ))
          )}
        </div>

        <aside className="opening-detail panel">
          {selectedOpening ? (
            <>
              <span className="eyebrow">{selectedOpening.isFavorite ? "已收藏开局" : "开局变化"}</span>
              <h3>{selectedOpening.name}</h3>
              <div className="opening-detail-facts">
                <span>出现次数</span>
                <strong>{selectedOpening.usageCount}</strong>
                <span>红方得分率</span>
                <strong>{formatWinRate(selectedOpening.winRate)}</strong>
                <span>局面 FEN</span>
                <code title={selectedOpening.fen}>{selectedOpening.fen}</code>
              </div>
              <ol className="opening-variation">
                {selectedOpening.moves.map((move, index) => (
                  <li key={`${move}-${index}`}>
                    <span>{index + 1}</span>
                    <strong>{move}</strong>
                  </li>
                ))}
              </ol>
            </>
          ) : (
            <p>选择一个开局后查看前 10 步变化。</p>
          )}
        </aside>
      </div>
    </section>
  );
}

export function filterOpeningRecords(openings: OpeningRecord[], query: string): OpeningRecord[] {
  const normalizedQuery = query.trim().toLocaleLowerCase();

  if (!normalizedQuery) {
    return openings;
  }

  return openings.filter((opening) =>
    [opening.name, opening.moves.join(" "), opening.tags.join(" "), opening.fen]
      .join(" ")
      .toLocaleLowerCase()
      .includes(normalizedQuery)
  );
}

export function formatWinRate(winRate: number): string {
  return `${winRate.toFixed(winRate % 1 === 0 ? 0 : 1)}%`;
}

function formatOpeningMoves(moves: string[]): string {
  return moves.length > 0 ? moves.join(" ") : "暂无走法";
}

function handleActionClick(event: MouseEvent<HTMLButtonElement>, action: () => void): void {
  event.stopPropagation();
  action();
}
