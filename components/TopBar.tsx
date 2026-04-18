import { useState } from "react";

interface TopBarProps {
  position: string;
  status: string;
  onMenuClick: (action: 'clear' | 'end' | 'help') => void;
}

export function TopBar({ position, status, onMenuClick }: TopBarProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  const handleMenuClick = () => {
    setMenuOpen(!menuOpen);
  };

  const handleMenuItemClick = (action: 'clear' | 'end' | 'help') => {
    setMenuOpen(false);
    onMenuClick(action);
  };

  return (
    <header className="topbar-new">
      <div className="topbar-left">
        <div className="interview-status">
          <span className="position">{position}</span>
          <span className="separator">·</span>
          <span className="status">{status}</span>
        </div>
      </div>
      <div className="topbar-right">
        <div className="menu-container">
          <button
            className="menu-button"
            onClick={handleMenuClick}
            type="button"
            title="菜单"
            aria-label="菜单"
          >
            ⋮
          </button>
          {menuOpen && (
            <div className="menu-dropdown">
              <button
                className="menu-item"
                onClick={() => handleMenuItemClick('clear')}
                type="button"
              >
                清空对话
              </button>
              <button
                className="menu-item"
                onClick={() => handleMenuItemClick('end')}
                type="button"
              >
                结束面试
              </button>
              <button
                className="menu-item"
                onClick={() => handleMenuItemClick('help')}
                type="button"
              >
                帮助
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}