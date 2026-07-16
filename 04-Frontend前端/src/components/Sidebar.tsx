import type { PageKey } from "../types";

interface SidebarProps {
  activePage: PageKey;
  onPageChange: (page: PageKey) => void;
}

const navItems: Array<{ key: PageKey; label: string }> = [
  { key: "home", label: "首页" },
  { key: "analysis", label: "AI分析" },
  { key: "engine-setup", label: "引擎设置" },
  { key: "engine-test", label: "AI测试" },
  { key: "review", label: "AI复盘" },
  { key: "review-report", label: "复盘报告" },
  { key: "library", label: "棋谱库" },
  { key: "history", label: "历史棋局" },
  { key: "openings", label: "开局库" },
  { key: "training", label: "训练中心" },
  { key: "career-training", label: "职业训练" },
  { key: "settings", label: "设置" }
];

export function Sidebar({ activePage, onPageChange }: SidebarProps) {
  return (
    <aside className="sidebar">
      <div className="sidebar-title">
        <span className="brand-mark">将</span>
        <div>
          <strong>jxy象棋AI</strong>
          <span>专业分析前端</span>
        </div>
      </div>

      <nav>
        {navItems.map((item) => (
          <button
            key={item.key}
            type="button"
            className={`nav-item ${activePage === item.key ? "active" : ""}`}
            onClick={() => onPageChange(item.key)}
          >
            {item.label}
          </button>
        ))}
      </nav>
    </aside>
  );
}
