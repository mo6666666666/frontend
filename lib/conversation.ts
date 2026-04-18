// 注意：已移除Prisma依赖，对话历史和消息存储功能暂缓实现
// import { encrypt } from '@/lib/encryption';

/**
 * 向对话添加消息
 * @param conversationId 对话ID
 * @param role 消息角色
 * @param content 消息内容
 * @returns 创建的消息ID
 */
export async function addMessageToConversation(
  conversationId: string,
  role: 'user' | 'assistant' | 'system',
  content: string,
): Promise<string> {
  // 暂缓实现消息存储功能，返回模拟消息ID
  console.log(`模拟存储消息: conversationId=${conversationId}, role=${role}, content=${content.substring(0, 50)}...`);
  return `mock_msg_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
}

/**
 * 验证对话是否属于指定用户
 * @param conversationId 对话ID
 * @param userId 用户ID
 * @returns 是否属于该用户
 */
export async function validateConversationOwnership(
  conversationId: string,
  userId: string,
): Promise<boolean> {
  // 暂缓实现对话所有权验证，默认返回true
  console.log(`模拟验证对话所有权: conversationId=${conversationId}, userId=${userId}`);
  return true;
}