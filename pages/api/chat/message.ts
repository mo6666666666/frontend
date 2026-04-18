import type { NextApiRequest, NextApiResponse } from "next";
import { getUserIdFromToken } from "@/lib/auth";
import { addMessageToConversation, validateConversationOwnership } from "@/lib/conversation";

const FASTAPI_BASE = process.env.FASTAPI_BASE || "http://localhost:8080";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  console.log(`[chat/message] ${req.method} ${req.url}`, { body: req.body, headers: req.headers });
  if (req.method !== "POST") {
    res.status(405).json({ code: 405, message: "Method Not Allowed", data: null });
    return;
  }

  const userId = await getUserIdFromToken(req.headers.authorization);

  const { conversationId, content } = req.body;

  if (!conversationId || !content) {
    res.status(400).json({ code: 400, message: "缺少必要参数：conversationId 或 content", data: null });
    return;
  }

  if (userId) {
    const isOwner = await validateConversationOwnership(conversationId, userId);
    if (!isOwner) {
      res.status(403).json({ code: 403, message: "无权访问此对话", data: null });
      return;
    }
  }

  try {
    // 存储用户消息
    await addMessageToConversation(conversationId, 'user', content);

    // 转发请求到FastAPI
    console.log(`[chat/message] 转发到FastAPI: ${FASTAPI_BASE}/api/chat/message`, { conversationId, content });
    const response = await fetch(`${FASTAPI_BASE}/api/chat/message`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(req.body)
    });
    console.log(`[chat/message] FastAPI响应状态: ${response.status}`);

    if (!response.ok) {
      throw new Error(`FastAPI请求失败: ${response.status}`);
    }

    // 设置SSE头
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("X-Accel-Buffering", "no");

    const reader = response.body?.getReader();
    const decoder = new TextDecoder();

    if (!reader) {
      throw new Error("无法读取响应流");
    }

    let assistantContent = '';
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const chunk = decoder.decode(value, { stream: true });
      buffer += chunk;

      // 处理SSE格式数据
      while (buffer.includes('\n\n')) {
        const eventEnd = buffer.indexOf('\n\n');
        const eventData = buffer.slice(0, eventEnd);
        buffer = buffer.slice(eventEnd + 2);

        if (eventData.startsWith('data: ')) {
          const jsonStr = eventData.slice(6);
          try {
            const data = JSON.parse(jsonStr);
            if (data.content) {
              assistantContent += data.content;
            }
          } catch {
            // 如果解析失败，忽略
          }
        }
      }

      // 将原始数据写回客户端
      res.write(chunk);
    }

    // 存储助理消息（如果存在内容）
    if (assistantContent.trim()) {
      await addMessageToConversation(conversationId, 'assistant', assistantContent);
    }

    res.end();
  } catch (error) {
    console.error("聊天消息处理失败:", error);
    if (!res.writableEnded) {
      res.status(500).json({ code: 500, message: "服务器内部错误", data: null });
    }
  }
}
