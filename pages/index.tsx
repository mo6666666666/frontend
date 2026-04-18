import Head from "next/head";
import { useEffect, useMemo, useRef, useState } from "react";
import { AuthModal } from "@/components/AuthModal";
import { ChatWindow } from "@/components/ChatWindow";
import { Logo } from "@/components/Logo";
import { ProfileModal } from "@/components/ProfileModal";
import { MessageInput } from "@/components/MessageInput";
import { Sidebar } from "@/components/Sidebar";
import { ThemeToggle } from "@/components/ThemeToggle";
import { TopBar } from "@/components/TopBar";
import { buildInterviewerReply, getQuestionsByRole } from "@/lib/interviewEngine";
import { api } from "@/lib/api";
import { clearPersistedState, loadPersistedState, savePersistedState } from "@/lib/persistence";
import { ChatMessage, Conversation, RoleId, ThemeMode, User } from "@/types/interview";

// 岗位名称映射
const POSITION_MAP: Record<RoleId, string> = {
  java_backend: "后端开发",
  web_frontend: "前端开发",
};


type ViewTab = "interview";

function uid(prefix: string) {
  return `${prefix}_${Date.now()}_${Math.random().toString(16).slice(2)}`;
}

function isClearCourse(input: string): boolean {
  const text = input.trim();
  if (!text) return false;
  if (text.length >= 20) return true;
  const patterns = [
    /前端|web|react|vue|next/i,
    /后端|backend|java|spring|python|fastapi|go|golang|node|express/i,
    /测试|qa|测开|自动化/i,
    /产品|pm|产品经理/i,
    /数据|data|分析|bi|数仓|算法/i,
    /运维|devops|sre|云原生|k8s|kubernetes|docker/i,
    /安卓|android|ios|swift|flutter/i,
    /安全|security|渗透/i,
  ];
  return patterns.some((re) => re.test(text));
}

function createConversation(roleId: RoleId): Conversation {
  const introMessages = [
    "开始之前，先告诉我你想面试的岗位/方向（例如：前端、后端、测试、产品、数据分析等）。",
    "你这次想模拟面试哪个岗位？直接说岗位/方向即可（例如：前端/后端/测试/产品/数据分析）。",
    "请先确认一下目标岗位/方向，我会按该岗位的能力要求开始提问。",
  ];
  const intro = introMessages[Math.abs(Date.now()) % introMessages.length];
  return {
    id: uid("conv"),
    title: "新面试对话",
    roleId,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    messages: [
      {
        id: uid("msg"),
        role: "assistant",
        content: intro,
        timestamp: Date.now()
      }
    ]
  };
}

export default function HomePage() {
  const [theme, setTheme] = useState<ThemeMode>("dark");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [authed, setAuthed] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [tab, setTab] = useState<ViewTab>("interview");
  const [roleId, setRoleId] = useState<RoleId>("web_frontend");
  const [actionLoading, setActionLoading] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [statusText, setStatusText] = useState<string | null>(null);
  const [conversations, setConversations] = useState<Conversation[]>([
    createConversation("web_frontend")
  ]);
  const [activeId, setActiveId] = useState<string>(conversations[0].id);
  const [askedMap, setAskedMap] = useState<Record<string, string[]>>({});
  const [courseMap, setCourseMap] = useState<Record<string, string>>({});
  const [user, setUser] = useState<User | null>(null);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [loadingConversations, setLoadingConversations] = useState(false);
  const [storageWarning, setStorageWarning] = useState<string | null>(null);
  const saveTimerRef = useRef<number | null>(null);
  const restoredFromStorageRef = useRef(false);

  const activeConversation = useMemo(
    () => conversations.find((conversation) => conversation.id === activeId) || conversations[0],
    [conversations, activeId]
  );

  // 面试进度状态
  const [interviewProgress, setInterviewProgress] = useState({
    currentQuestion: 0,
    totalQuestions: 8,
    position: "面试",
  });


  const updateMessages = (message: ChatMessage) => {
    setConversations((prev) =>
      prev.map((conversation) =>
        conversation.id === activeConversation.id
          ? {
              ...conversation,
              updatedAt: Date.now(),
              messages: [...conversation.messages, message]
            }
          : conversation
      )
    );
  };

  const replaceMessageContent = (messageId: string, content: string, loading?: boolean) => {
    setConversations((prev) =>
      prev.map((conversation) =>
        conversation.id === activeConversation.id
          ? {
              ...conversation,
              updatedAt: Date.now(),
              messages: conversation.messages.map((message) =>
                message.id === messageId ? { ...message, content, ...(loading !== undefined && { loading }) } : message
              )
            }
          : conversation
      )
    );
  };

  const requireAuth = (handler: () => Promise<void> | void) => {
    if (!authed) {
      setAuthOpen(true);
      return;
    }
    void handler();
  };

  // 获取用户资料
  const fetchUserProfile = async (): Promise<User> => {
    try {
      const userData = await api.getUserProfile();
      setUser(userData);
      return userData;
    } catch (error) {
      console.error("获取用户资料失败:", error);
      // 如果获取用户资料失败，可能是token无效，清除token
      localStorage.removeItem('auth_token');
      setAuthed(false);
      setUser(null);
      // 重新抛出错误，以便上层调用者可以捕获
      throw error;
    }
  };

  // 加载用户对话历史
  const loadConversations = async () => {
    if (!authed) return;
    setLoadingConversations(true);
    try {
      const conversationsData = await api.listConversations();
      if (conversationsData.length > 0) {
        setConversations(conversationsData);
        setActiveId(conversationsData[0].id);
        // 初始化askedMap
        const newAskedMap: Record<string, string[]> = {};
        const newCourseMap: Record<string, string> = {};
        conversationsData.forEach(conv => {
          // 这里可以根据消息内容提取已问问题，简单实现：初始为空
          newAskedMap[conv.id] = [];
          newCourseMap[conv.id] = "";
        });
        setAskedMap(newAskedMap);
        setCourseMap(newCourseMap);
      }
    } catch (error) {
      console.error("加载对话历史失败:", error);
      // 保持现有对话不变
    } finally {
      setLoadingConversations(false);
    }
  };

  // 登录成功处理
  const handleLoginSuccess = async (token: string, userData?: User) => {
    localStorage.setItem('auth_token', token);
    setAuthed(true);
    if (userData) {
      setUser(userData);
    } else {
      // 如果没有传入用户数据，则获取用户资料
      await fetchUserProfile();
    }
    // 加载对话历史
    await loadConversations();
  };

  const handleCreateConversation = () =>
    requireAuth(async () => {
      setActionLoading(true);
      setActionError(null);
      let newConversation = createConversation(roleId);
      try {
        const remote = await api.createConversation({ title: newConversation.title, roleId });
        // 使用服务器返回的完整对话对象
        newConversation = remote;
      } catch (error) {
        setActionError((error as Error).message || "创建会话接口失败，已使用本地会话");
      }
      setConversations((prev) => [newConversation, ...prev]);
      setActiveId(newConversation.id);
      setAskedMap((prev) => ({ ...prev, [newConversation.id]: [] }));
      setCourseMap((prev) => ({ ...prev, [newConversation.id]: "" }));
      setTab("interview");
      setActionLoading(false);
    });

  // 用户卡片点击处理
  const handleUserCardClick = () => {
    if (!authed) {
      setAuthOpen(true);
    } else {
      setProfileModalOpen(true);
    }
  };

  // 设置按钮点击处理
  const handleSettingsClick = () => {
    if (!authed) {
      setAuthOpen(true);
    } else {
      setProfileModalOpen(true);
    }
  };

  const handleUploadResume = (event: React.ChangeEvent<HTMLInputElement>) =>
    requireAuth(async () => {
      const file = event.target.files?.[0];
      if (!file) {
        return;
      }
      setActionLoading(true);
      setActionError(null);
      let message = `已选择文件：${file.name}，等待后端上传接口接入后完成解析。`;
      try {
        await api.uploadResume(activeConversation.id, file);
        message = `简历 ${file.name} 上传成功，等待解析结果。`;
      } catch (error) {
        setActionError((error as Error).message || "简历上传失败，已保留本地提示");
      }
      updateMessages({
        id: uid("msg"),
        role: "system",
        content: message,
        timestamp: Date.now()
      });
      setActionLoading(false);
    });

  const handleSend = async (content: string) => {
      console.log('handleSend called with content:', content);
      setActionLoading(true);
      setIsStreaming(true);
      setActionError(null);
      updateMessages({
        id: uid("msg"),
        role: "user",
        content,
        timestamp: Date.now()
      });

      const DEFAULT_NUM = "8";
      const currentCourse = courseMap[activeConversation.id] || "";
      const isSelectingCourse = !currentCourse;
      if (isSelectingCourse && !isClearCourse(content)) {
        const assistantMsgId = uid("msg");
        updateMessages({
          id: assistantMsgId,
          role: "assistant",
          content:
            "为了让面试题更贴近你的目标，我需要你把岗位说得更明确一点。\n\n例如：\n- 前端（React/Vue/Next.js，偏 B 端或 C 端）\n- 后端（Java Spring / Python FastAPI / Go）\n- 测试（功能/自动化/测开）\n\n你想面试哪个方向？可以顺便告诉我你的主要技术栈/年限。",
          loading: false,
          timestamp: Date.now()
        });
        setIsStreaming(false);
        setActionLoading(false);
        return;
      }
      if (isSelectingCourse) {
        setCourseMap((prev) => ({ ...prev, [activeConversation.id]: content.trim() }));
      }

      const assistantMsgId = uid("msg");
      updateMessages({
        id: assistantMsgId,
        role: "assistant",
        content: "",
        loading: true,
        timestamp: Date.now()
      });

      const asked = askedMap[activeConversation.id] || [];
      let fullReply = "";

      try {
        console.log('handleSend: calling api.sendMessageStream');
        const response = await api.sendMessageStream({
          conversationId: activeConversation.id,
          content: isSelectingCourse ? "开始" : content,
          course: isSelectingCourse ? content.trim() : currentCourse,
          num: DEFAULT_NUM
        });
        console.log('handleSend: response status', response.status, response.ok);

        if (!response.ok) {
          // 尝试读取错误消息
          const errorText = await response.text();
          let errorMessage = `请求失败: ${response.status}`;
          try {
            const errorJson = JSON.parse(errorText);
            if (errorJson.message) {
              errorMessage = errorJson.message;
            }
          } catch {
            // 如果不是JSON，使用原始文本
            if (errorText) {
              errorMessage = errorText;
            }
          }
          throw new Error(errorMessage);
        }

        // 检查响应内容类型是否为SSE
        const contentType = response.headers.get('content-type');
        if (!contentType || !contentType.includes('text/event-stream')) {
          // 如果不是SSE流，尝试读取JSON响应
          const data = await response.json();
          if (data.content) {
            // 如果有content字段，直接使用
            fullReply = data.content;
            replaceMessageContent(assistantMsgId, fullReply, false);
          } else {
            throw new Error(`意外的响应格式: ${contentType}`);
          }
        } else {
          // 处理SSE流
          const reader = response.body?.getReader();
          const decoder = new TextDecoder();
          let buffer = "";

          if (reader) {
            while (true) {
              const { done, value } = await reader.read();
              if (done) break;

              buffer += decoder.decode(value, { stream: true });

              while (buffer.includes("\n\n")) {
                const eventEnd = buffer.indexOf("\n\n");
                const eventData = buffer.slice(0, eventEnd);
                buffer = buffer.slice(eventEnd + 2);

                if (eventData.startsWith("data: ")) {
                  const jsonStr = eventData.slice(6);
                  try {
                    const data = JSON.parse(jsonStr);
                    if (data.content) {
                      fullReply += data.content;
                      replaceMessageContent(assistantMsgId, fullReply, true);
                    }
                  } catch {
                    fullReply += jsonStr;
                    replaceMessageContent(assistantMsgId, fullReply, true);
                  }
                }
              }
            }
          }
          // 流处理结束后，确保最终内容更新
          const finalText = fullReply.trim() ? fullReply : "（暂无回复）";
          replaceMessageContent(assistantMsgId, finalText, false);
        }
        console.log('handleSend: success, setting isStreaming false');
        setIsStreaming(false);
      } catch (error) {
        replaceMessageContent(assistantMsgId, "", false);
        const local = buildInterviewerReply(roleId, content, asked);
        replaceMessageContent(assistantMsgId, local.reply, false);
        setActionError((error as Error).message || "对话接口失败，已切换本地追问引擎");
        console.log('handleSend: error, setting isStreaming false', error);
        setIsStreaming(false);
      }

      console.log('handleSend: setting actionLoading false');
      setActionLoading(false);
    };


  const handleMenuAction = (action: 'clear' | 'end' | 'help') => {
    if (action === 'clear') {
      // 清空对话逻辑
      if (window.confirm('确定要清空当前对话吗？')) {
        setConversations(prev => prev.map(conv =>
          conv.id === activeConversation.id
            ? { ...conv, messages: conv.messages.slice(0, 1) } // 保留第一条欢迎消息
            : conv
        ));
      }
    } else if (action === 'end') {
      // 结束面试逻辑
      if (window.confirm('确定要结束当前面试吗？')) {
        // 这里可以添加结束面试的逻辑，比如标记为已完成
        alert('面试已结束');
      }
    } else if (action === 'help') {
      // 帮助逻辑
      window.open('https://help.example.com', '_blank');
    }
  };

  const handleRegenerate = async (assistantMessageId: string) => {
    const messages = activeConversation.messages;
    const targetIndex = messages.findIndex((item) => item.id === assistantMessageId);
    if (targetIndex <= 0) {
      return;
    }
    let userText = "";
    for (let index = targetIndex - 1; index >= 0; index -= 1) {
      if (messages[index].role === "user") {
        userText = messages[index].content;
        break;
      }
    }
    if (!userText) {
      return;
    }
    const asked = askedMap[activeConversation.id] || [];
    let reply = "";
    if (authed) {
      try {
        const remote = await api.sendMessage({ conversationId: activeConversation.id, content: userText });
        reply = remote.assistantReply;
      } catch (error) {
        const local = buildInterviewerReply(roleId, userText, asked);
        reply = local.reply;
        setActionError((error as Error).message || "重新生成失败，已切换本地追问引擎");
      }
    } else {
      const local = buildInterviewerReply(roleId, userText, asked);
      reply = local.reply;
    }
    if (!reply) {
      return;
    }
    replaceMessageContent(assistantMessageId, reply);
  };

  // 组件加载时检查token，验证token有效性但不自动提示登录
  useEffect(() => {
    const token = localStorage.getItem('auth_token');
    if (!token) {
      // 没有token，保持未认证状态，不打开登录模态框
      setAuthed(false);
      setUser(null);
      return;
    }

    if (!authed) {
      // 有token但未认证，尝试获取用户资料验证token有效性
      const validateToken = async () => {
        try {
          setAuthed(true);
          await fetchUserProfile();
          // 获取用户资料成功，token有效
        } catch (error) {
          console.error("Token验证失败:", error);
          // token无效或获取用户资料失败，fetchUserProfile已清除token并设置authed=false
          // 这里不需要额外处理，fetchUserProfile已经处理了错误
        }
      };
      validateToken();
    }
  }, []);

  // 从本地缓存恢复对话
  useEffect(() => {
    if (typeof window === "undefined") return;
    const loaded = loadPersistedState();
    if (!loaded) return;
    const safeConversations = loaded.conversations;
    if (!safeConversations.length) return;
    const safeActiveId = safeConversations.some((c) => c.id === loaded.activeId)
      ? loaded.activeId
      : safeConversations[0].id;
    restoredFromStorageRef.current = true;
    setConversations(safeConversations);
    setActiveId(safeActiveId);
    setAskedMap(loaded.askedMap || {});
    setCourseMap(loaded.courseMap || {});
  }, []);

  // 实时保存对话到本地缓存（带防抖）
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current);
    }
    saveTimerRef.current = window.setTimeout(() => {
      const result = savePersistedState({
        version: 1,
        updatedAt: Date.now(),
        activeId,
        conversations,
        askedMap,
        courseMap
      });
      if (!result.ok) {
        setStorageWarning(result.message || "本地缓存写入失败");
        return;
      }
      if (result.nearLimit) {
        setStorageWarning("本地缓存空间接近上限，建议清理历史记录或点击右下角🧹清除缓存。");
        return;
      }
      setStorageWarning(null);
    }, 300);
    return () => {
      if (saveTimerRef.current) {
        window.clearTimeout(saveTimerRef.current);
      }
    };
  }, [activeId, conversations, askedMap, courseMap]);

  const handleClearLocalCache = () => {
    if (typeof window === "undefined") return;
    clearPersistedState();
    restoredFromStorageRef.current = false;
    const defaultConversation = createConversation("web_frontend");
    setConversations([defaultConversation]);
    setActiveId(defaultConversation.id);
    setAskedMap({ [defaultConversation.id]: [] });
    setCourseMap({ [defaultConversation.id]: "" });
    setStorageWarning("本地缓存已清除");
  };

  // 认证状态变化时加载或重置对话历史
  useEffect(() => {
    if (authed) {
      // 用户已认证，加载对话历史
      loadConversations();
    } else {
      if (restoredFromStorageRef.current) {
        return;
      }
      // 用户未认证，重置为默认本地对话
      const defaultConversation = createConversation("web_frontend");
      setConversations([defaultConversation]);
      setActiveId(defaultConversation.id);
      setAskedMap({ [defaultConversation.id]: [] });
      setCourseMap({ [defaultConversation.id]: "" });
    }
  }, [authed]);

  useEffect(() => {
    if (actionLoading) {
      setStatusText("正在同步数据...");
      return;
    }
    if (actionError) {
      setStatusText(actionError);
      return;
    }
    setStatusText(null);
  }, [actionLoading, actionError]);

  // 更新面试进度
  useEffect(() => {
    const course = (courseMap[activeConversation.id] || "").trim();
    const userCount = activeConversation.messages.filter((m) => m.role === "user").length;
    const answered = Math.max(0, userCount - (course ? 1 : 0));
    const totalQuestions = 8;

    setInterviewProgress({
      currentQuestion: answered,
      totalQuestions,
      position: course || POSITION_MAP[activeConversation.roleId] || "面试",
    });
  }, [activeConversation.id, activeConversation.roleId, activeConversation.messages, courseMap]);

  return (
    <>
      <Head>
        <title>AI 模拟面试与能力提升软件</title>
        <meta name="description" content="模拟面试、岗位题库、语音交互、能力分析一体化前端" />
      </Head>
      <main className={`app theme-${theme}`}>
        <Sidebar
          collapsed={sidebarCollapsed}
          onToggle={() => setSidebarCollapsed((prev) => !prev)}
          conversations={conversations}
          activeId={activeConversation.id}
          onSelect={(id) => {
            setActiveId(id);
          }}
          onCreate={handleCreateConversation}
          theme={theme}
          onThemeToggle={() => setTheme((prev) => (prev === "dark" ? "light" : "dark"))}
          askedMap={askedMap}
          courseMap={courseMap}
          user={user}
          onUserCardClick={handleUserCardClick}
          onSettingsClick={handleSettingsClick}
          onClearLocalCache={handleClearLocalCache}
        />
        <div className="main-content">
          <TopBar
            position={interviewProgress.position}
            status={
              (courseMap[activeConversation.id] || "").trim()
                ? `模拟面试 · 第${Math.min(interviewProgress.currentQuestion + 1, interviewProgress.totalQuestions)}题`
                : "请选择岗位后开始"
            }
            onMenuClick={handleMenuAction}
          />
          {statusText ? <div className="global-status">{statusText}</div> : storageWarning ? <div className="global-status">{storageWarning}</div> : null}
          <div className="chat-container">
            <ChatWindow messages={activeConversation.messages} onRegenerate={handleRegenerate} />
            <MessageInput
              onSend={handleSend}
              disabled={actionLoading}
              onUploadResume={handleUploadResume}
              currentQuestion={interviewProgress.currentQuestion}
              totalQuestions={interviewProgress.totalQuestions}
            />
          </div>
        </div>
      </main>
      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} onAuthed={handleLoginSuccess} />
      <ProfileModal
        open={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
        user={user}
        onUpdate={(updatedUser) => setUser(updatedUser)}
      />
    </>
  );
}
