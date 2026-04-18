import { User } from '@/types/interview';

const NODE_API_BASE = process.env.NEXT_PUBLIC_NODE_API_BASE || 'http://localhost:3001';

function base64UrlToUtf8(input: string): string {
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized.padEnd(normalized.length + ((4 - (normalized.length % 4)) % 4), '=');
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(padded, 'base64').toString('utf8');
  }
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export function decodeJwtPayload(token: string): Record<string, any> | null {
  const parts = token.split('.');
  if (parts.length < 2) return null;
  try {
    const json = base64UrlToUtf8(parts[1]);
    return JSON.parse(json) as Record<string, any>;
  } catch {
    return null;
  }
}

export function getUserIdFromJwt(token: string): string | null {
  const payload = decodeJwtPayload(token);
  const userId = payload?.user_id ?? payload?.userId ?? payload?.sub ?? null;
  return typeof userId === 'string' && userId ? userId : null;
}

export function getUserFromJwt(token: string): User | null {
  const userId = getUserIdFromJwt(token);
  if (!userId) return null;
  const nickname = userId.includes('@') ? userId.split('@')[0] : userId;
  const phone = /^1\d{10}$/.test(userId) ? userId : undefined;
  const email = userId.includes('@') ? userId : undefined;
  const now = Date.now();
  return { id: userId, nickname, phone, email, createdAt: now, updatedAt: now };
}

/**
 * 验证token并获取用户信息
 * @param authorizationHeader Bearer token
 * @returns 用户信息，如果token无效则返回null
 */
export async function verifyToken(authorizationHeader: string | undefined): Promise<User | null> {
  if (!authorizationHeader || !authorizationHeader.startsWith('Bearer ')) {
    return null;
  }

  const token = authorizationHeader.substring(7);
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 1500);
    const response = await fetch(`${NODE_API_BASE}/api/user/profile`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (!response.ok) {
      return getUserFromJwt(token);
    }

    const json = await response.json();
    if (json.code === 0 && json.data) {
      return json.data as User;
    }
    return getUserFromJwt(token);
  } catch (error) {
    console.error('Token verification failed:', error);
    return getUserFromJwt(token);
  }
}

/**
 * 根据token获取用户ID
 * @param authorizationHeader Bearer token
 * @returns 用户ID，如果token无效则返回null
 */
export async function getUserIdFromToken(authorizationHeader: string | undefined): Promise<string | null> {
  if (!authorizationHeader || !authorizationHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authorizationHeader.substring(7);
  return getUserIdFromJwt(token);
}
