import {
  Conversation,
  InterviewReport,
  RegisterMethod,
  RoleId,
  User,
  UserUpdatePayload
} from "@/types/interview";
import { getUserFromJwt } from "@/lib/auth";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "/api";
const NODE_API_BASE = process.env.NEXT_PUBLIC_NODE_API_BASE || "http://localhost:3001";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null;

  // 创建Headers对象来处理不同类型的headers输入
  const headers = new Headers(init?.headers);

  // 只有未设置Content-Type且body不是FormData时才添加默认Content-Type
  if (!headers.has('Content-Type') && !(init?.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers
  });

  const json = await response.json().catch(() => null);

  if (!response.ok) {
    // 尝试从响应中提取错误信息
    let errorMessage = `API请求失败: ${response.status}`;
    if (json && typeof json === "object") {
      if (json.message) {
        errorMessage = json.message;
      } else if (json.data?.message) {
        errorMessage = json.data.message;
      }
    }
    console.log('request函数错误响应:', {
      path,
      status: response.status,
      statusText: response.statusText,
      json,
      errorMessage,
      url: `${API_BASE}${path}`
    });
    // 检查是否为token无效错误
    if (response.status === 401 || response.status === 403 ||
        errorMessage.includes('token') || errorMessage.includes('无效') ||
        errorMessage.includes('invalid') || errorMessage.includes('Invalid')) {
      console.log('request函数检测到token无效错误，清除本地token');
      // 清除无效的token
      localStorage.removeItem('auth_token');
      throw new Error('登录已过期，请重新登录');
    }
    throw new Error(errorMessage);
  }

  if (json && typeof json === "object" && "data" in json) {
    return json.data as T;
  }
  return json as T;
}

export const api = {
  listRoles: () =>
    request<{ list: Array<{ id: RoleId; name: string }> }>("/meta/roles"),
  listKnowledge: (roleId: RoleId) =>
    request<{
      roleId: RoleId;
      items: Array<{ id: string; topic: string; points: string[]; commonPitfalls: string[] }>;
    }>(`/knowledge?roleId=${encodeURIComponent(roleId)}`),
  listQuestions: (roleId: RoleId) =>
    request<{
      roleId: RoleId;
      questions: Array<{ id: string; category: string; question: string }>;
    }>(`/questions?roleId=${encodeURIComponent(roleId)}`),
  login: (payload: { account: string; password: string }) =>
    request<{ token: string; userId: string; email?: string; phone?: string }>("/auth/login", {
      method: "POST",
      body: JSON.stringify(payload)
    }),
  register: (payload: {
    method: RegisterMethod;
    account: string;
    password: string;
    verifyCode: string;
  }) =>
    request<{ userId: string; email?: string; phone?: string; createdAt?: any; message?: string }>(
      "/auth/register",
      {
      method: "POST",
      body: JSON.stringify({
        account: payload.account,
        password: payload.password,
        verifyCode: payload.verifyCode,
        // method 字段不发送给后端，后端从 account 格式推断
      })
      }
    ),
  sendVerificationCode: (account: string) => {
    return request<{
      success: boolean;
      message: string;
      account: string;
      codeLength: number;
      expiresIn?: number;
    }>("/auth/send-verification", {
      method: "POST",
      body: JSON.stringify({ account })
    });
  },
  listConversations: (roleId?: RoleId) =>
    request<Conversation[]>(
      `/conversations${roleId ? `?roleId=${encodeURIComponent(roleId)}` : ""}`
    ),
  createConversation: (payload: { title: string; roleId: RoleId }) =>
    request<Conversation>("/conversations", {
      method: "POST",
      body: JSON.stringify(payload)
    }),
  uploadResume: (conversationId: string, file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    return fetch(`${API_BASE}/conversations/${conversationId}/resume`, {
      method: "POST",
      body: formData
    });
  },
  sendMessage: (payload: { conversationId: string; content: string }) =>
    request<{ assistantReply: string; keywords: string[]; questionId?: string }>("/chat/message", {
      method: "POST",
      body: JSON.stringify(payload)
    }),
  sendMessageStream: (payload: { conversationId: string; content: string; course?: string; num?: string }) => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null;
    const headers: HeadersInit = { "Content-Type": "application/json" };
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }
    return fetch(`${API_BASE}/chat/message`, {
      method: "POST",
      headers,
      body: JSON.stringify(payload)
    });
  },
  generateReport: (payload: {
    conversationId: string;
    roleId: RoleId;
  }) =>
    request<InterviewReport>("/analysis/report", {
      method: "POST",
      body: JSON.stringify(payload)
    }),
  // 用户资料相关API - 优先从本地token/缓存构造，避免因Node后端未启动导致登录态不可用
  getUserProfile: () => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null;
    if (!token) {
      throw new Error("未找到认证token，请先登录");
    }
    const cached = typeof window !== 'undefined' ? localStorage.getItem('auth_user') : null;
    if (cached) {
      try {
        const parsed = JSON.parse(cached) as User;
        if (parsed?.id) return Promise.resolve(parsed);
      } catch {}
    }

    const derived = getUserFromJwt(token);
    if (derived) {
      try {
        localStorage.setItem('auth_user', JSON.stringify(derived));
      } catch {}
      return Promise.resolve(derived);
    }

    return Promise.resolve({
      id: "unknown",
      nickname: "用户",
      createdAt: Date.now(),
      updatedAt: Date.now()
    } as User);
  },
  updateUserProfile: (payload: UserUpdatePayload) => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null;
    if (!token) {
      throw new Error("未找到认证token，请先登录");
    }

    return fetch(`${NODE_API_BASE}/api/user/profile`, {
      method: "PATCH",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    }).then(async (response) => {
      const json = await response.json();
      if (!response.ok) {
        console.log('updateUserProfile错误响应:', {
          status: response.status,
          statusText: response.statusText,
          json,
          url: `${NODE_API_BASE}/api/user/profile`
        });
        // 检查是否为token无效错误
        if (response.status === 401 || response.status === 403 ||
            json.message?.includes('token') || json.message?.includes('无效') ||
            json.message?.includes('invalid') || json.message?.includes('Invalid')) {
          console.log('检测到token无效错误，清除本地token');
          // 清除无效的token
          localStorage.removeItem('auth_token');
          throw new Error('登录已过期，请重新登录');
        }
        throw new Error(json.message || `请求失败: ${response.status}`);
      }
      return json.data;
    });
  },
  uploadAvatar: (file: File) => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null;
    if (!token) {
      throw new Error("未找到认证token，请先登录");
    }

    const formData = new FormData();
    formData.append("avatar", file);

    return fetch(`${NODE_API_BASE}/api/user/avatar`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${token}`
        // 注意：不要设置Content-Type，让浏览器自动设置multipart/form-data
      },
      body: formData
    }).then(async (response) => {
      const json = await response.json();
      if (!response.ok) {
        console.log('uploadAvatar错误响应:', {
          status: response.status,
          statusText: response.statusText,
          json,
          url: `${NODE_API_BASE}/api/user/avatar`
        });
        // 检查是否为token无效错误
        if (response.status === 401 || response.status === 403 ||
            json.message?.includes('token') || json.message?.includes('无效') ||
            json.message?.includes('invalid') || json.message?.includes('Invalid')) {
          console.log('检测到token无效错误，清除本地token');
          // 清除无效的token
          localStorage.removeItem('auth_token');
          throw new Error('登录已过期，请重新登录');
        }
        throw new Error(json.message || `请求失败: ${response.status}`);
      }
      return json.data;
    });
  }
};
