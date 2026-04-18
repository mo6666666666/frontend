import { ThemeMode } from "@/types/interview";

interface ThemeToggleProps {
  theme: ThemeMode;
  onToggle: () => void;
}

export function ThemeToggle({ theme, onToggle }: ThemeToggleProps) {
  return (
    <button className="theme-toggle" onClick={onToggle} type="button" title={theme === "dark" ? "切换浅色主题" : "切换深色主题"}>
      {theme === "dark" ? "◑" : "◐"}
    </button>
  );
}
