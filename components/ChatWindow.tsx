import { useEffect, useRef } from "react";
import { ChatMessage } from "@/types/interview";
import { MessageBubble } from "./MessageBubble";

interface ChatWindowProps {
  messages: ChatMessage[];
  onRegenerate: (assistantMessageId: string) => void;
}

export function ChatWindow({ messages, onRegenerate }: ChatWindowProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  // 自动滚动到底部
  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, [messages]);

  return (
    <div className="chat-window" ref={containerRef}>
      {messages.map((message) => (
        <MessageBubble
          key={message.id}
          message={message}
          isInterviewer={message.role === "assistant"}
          onRegenerate={message.role === "assistant" ? onRegenerate : undefined}
        />
      ))}
    </div>
  );
}
