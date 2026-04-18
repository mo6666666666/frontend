import type { NextApiRequest, NextApiResponse } from "next";
import { RoleId, Conversation as ConversationType } from "@/types/interview";
import { getUserIdFromToken } from "@/lib/auth";
// 注意：已移除Prisma依赖，对话历史和消息存储功能暂缓实现
// import { decrypt, isEncrypted } from "@/lib/encryption";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  // 验证用户身份
  const userId = await getUserIdFromToken(req.headers.authorization);
  if (!userId) {
    res.status(401).json({ code: 401, message: "未授权，请先登录", data: null });
    return;
  }

  if (req.method === "GET") {
    const roleId = (req.query.roleId as RoleId) || undefined;

    // 暂缓实现对话历史功能，返回空数组
    console.log(`模拟获取对话列表: userId=${userId}, roleId=${roleId}`);

    res.status(200).json({
      code: 0,
      message: "ok",
      data: [],
    });
    return;
  }

  if (req.method === "POST") {
    const body = req.body || {};
    const { title, roleId } = body;

    if (!title || !roleId) {
      res.status(400).json({ code: 400, message: "缺少必要参数：title 或 roleId", data: null });
      return;
    }

    // 暂缓实现对话存储功能，返回模拟对话
    console.log(`模拟创建对话: userId=${userId}, title=${title}, roleId=${roleId}`);

    const now = Date.now();
    const conversationId = `mock_conv_${now}_${Math.random().toString(36).substring(2, 9)}`;
    const messageId = `mock_msg_${now}_${Math.random().toString(36).substring(2, 9)}`;

    const mockConversation: ConversationType = {
      id: conversationId,
      title,
      roleId: roleId as RoleId,
      createdAt: now,
      updatedAt: now,
      messages: [
        {
          id: messageId,
          role: 'assistant',
          content: '你好，欢迎参加面试。请先做一个简单的自我介绍。',
          timestamp: now,
        },
      ],
    };

    res.status(200).json({
      code: 0,
      message: "ok",
      data: mockConversation,
    });
    return;
  }

  res.status(405).json({ code: 405, message: "Method Not Allowed", data: null });
}
