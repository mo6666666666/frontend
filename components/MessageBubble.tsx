import { ChatMessage } from "@/types/interview";
import { useEffect, useState } from "react";

interface MessageBubbleProps {
  message: ChatMessage;
  isInterviewer: boolean;
  onRegenerate?: (messageId: string) => void;
}

export function MessageBubble({ message, isInterviewer, onRegenerate }: MessageBubbleProps) {
  const [mounted, setMounted] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const formatTime = (timestamp: number) => {
    const date = new Date(timestamp);
    const hh = `${date.getHours()}`.padStart(2, "0");
    const mm = `${date.getMinutes()}`.padStart(2, "0");
    return `${hh}:${mm}`;
  };

  const copyMessage = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    } catch (_) {
      setCopied(false);
    }
  };

  const renderContent = () => {
    if (message.loading) {
      return (
        <div className="typing-indicator">
          <span></span>
          <span></span>
          <span></span>
        </div>
      );
    }
    if (!message.content) {
      return null;
    }

    // 简单的Markdown渲染（后续可以替换为react-markdown）
    const content = message.content
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.*?)\*/g, '<em>$1</em>')
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\n/g, '<br>');

    const linkified = content.replace(/https?:\/\/[^\s<]+/g, (raw) => {
      let url = raw;
      let trailing = "";
      while (url.length > 0 && /[)\],.!?，。；】」]/.test(url[url.length - 1])) {
        trailing = url[url.length - 1] + trailing;
        url = url.slice(0, -1);
      }
      const text = /\.(docx|pdf|doc)\b/i.test(url) ? "下载报告" : url;
      return `<a href="${url}" target="_blank" rel="noopener noreferrer">${text}</a>${trailing}`;
    });

    return <div dangerouslySetInnerHTML={{ __html: linkified }} />;
  };

  return (
    <div className={`msg-row ${isInterviewer ? "row-other" : "row-self"}`}>
      {/* 头像 */}
      <div className="avatar">
        {isInterviewer ? "👨‍💼" : "👤"}
      </div>

      {/* 消息气泡 */}
      <div className={`msg ${isInterviewer ? "assistant" : "user"}`}>
        {/* 消息内容 */}
        <div className="msg-content">
          {renderContent()}
        </div>

        {/* 消息底部：时间和操作按钮 */}
        <div className="msg-footer">
          <time>{mounted ? formatTime(message.timestamp) : "--:--"}</time>
          <div className="msg-corner-actions">
            <button
              type="button"
              onClick={copyMessage}
              title={copied ? "已复制到剪贴板" : "复制到剪贴板"}
            >
              {copied ? "✓" : "⎘"}
            </button>
            {isInterviewer && onRegenerate && (
              <button
                type="button"
                onClick={() => onRegenerate(message.id)}
                title="重新生成回答"
              >
                ⟳
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
