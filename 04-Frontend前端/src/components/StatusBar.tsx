interface StatusBarProps {
  message: string;
  currentMoveText: string;
  engineStatusText: string;
}

export function StatusBar({ message, currentMoveText, engineStatusText }: StatusBarProps) {
  return (
    <footer className="status-bar">
      <span>引擎状态：{engineStatusText}</span>
      <span>当前步：{currentMoveText}</span>
      <span>前端版本：v1.0.0</span>
      <strong>{message}</strong>
    </footer>
  );
}
