interface StatusBarProps {
  message: string;
  currentMoveText: string;
}

export function StatusBar({ message, currentMoveText }: StatusBarProps) {
  return (
    <footer className="status-bar">
      <span>引擎状态：模拟数据</span>
      <span>当前步：{currentMoveText}</span>
      <span>前端版本：v0.1</span>
      <strong>{message}</strong>
    </footer>
  );
}
