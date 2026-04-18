import { Conversation, ThemeMode, User } from "@/types/interview";
import { getQuestionsByRole } from "@/lib/interviewEngine";

// 岗位名称映射
const POSITION_MAP: Record<string, string> = {
  java_backend: "后端开发",
  web_frontend: "前端开发",
  // 添加更多映射
  product_manager: "产品经理",
};

interface SidebarProps {
  collapsed?: boolean;
  onToggle: () => void;
  conversations: Conversation[];
  activeId: string;
  onSelect: (id: string) => void;
  onCreate: () => void;
  theme: ThemeMode;
  onThemeToggle: () => void;
  askedMap?: Record<string, string[]>;
  courseMap?: Record<string, string>;
  user?: User | null;
  onUserCardClick: () => void;
  onSettingsClick: () => void;
  onClearLocalCache: () => void;
}

// 格式化日期
const formatDate = (timestamp: number) => {
  const date = new Date(timestamp);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
};

// 计算面试进度
const calculateProgress = (conversation: Conversation, course?: string) => {
  const userCount = conversation.messages.filter((m) => m.role === "user").length;
  const answered = Math.max(0, userCount - (course ? 1 : 0));
  const totalQuestions = 8;

  if (answered === 0) return "未开始";
  if (answered >= totalQuestions) return "已完成";
  return `${answered}/${totalQuestions}题`;
};

const extractConversationTitle = (conversation: Conversation, course?: string) => {
  const direction = (course || "").trim();
  const text = conversation.messages
    .filter((m) => m.role !== "system")
    .map((m) => m.content)
    .join(" ")
    .slice(0, 900);

  const techKeywords = [
    "React",
    "Vue",
    "Next.js",
    "TypeScript",
    "JavaScript",
    "Node",
    "Express",
    "Java",
    "Spring",
    "Spring Boot",
    "MySQL",
    "Redis",
    "Docker",
    "Kubernetes",
    "Python",
    "FastAPI",
  ];

  const hits = techKeywords.filter((k) => new RegExp(`\\b${k.replace(".", "\\.")}\\b`, "i").test(text));
  const uniqHits = Array.from(new Set(hits)).slice(0, 3);

  const projectKeywords = ["电商", "后台", "管理", "中台", "平台", "系统", "App", "小程序", "B端", "C端"];
  const projectHit = projectKeywords.find((k) => text.includes(k));

  const parts = [direction || conversation.title || POSITION_MAP[conversation.roleId] || "面试"].filter(Boolean);
  if (uniqHits.length) parts.push(uniqHits.join("/"));
  if (projectHit) parts.push(projectHit);

  const joined = parts.join(" · ").replace(/\s+/g, " ").trim();
  if (joined.length <= 26) return joined;
  return `${joined.slice(0, 25)}…`;
};

export function Sidebar({
  collapsed,
  onToggle,
  conversations,
  activeId,
  onSelect,
  onCreate,
  theme,
  onThemeToggle,
  askedMap = {},
  courseMap = {},
  user,
  onUserCardClick,
  onSettingsClick,
  onClearLocalCache
}: SidebarProps) {

  return (
    <aside className={`sidebar-new ${collapsed ? "collapsed" : ""}`}>
      {/* 折叠按钮 */}
      <button
        type="button"
        className="sidebar-toggle"
        onClick={onToggle}
        aria-label={collapsed ? "展开侧边栏" : "收起侧边栏"}
      >
        {collapsed ? "▶" : "◀"}
      </button>

      <div className={`sidebar-content ${collapsed ? "hidden" : ""}`}>
        {/* 顶部：新建面试按钮 */}
        <div className="sidebar-top">
          <button className="sidebar-create-btn" onClick={onCreate} type="button">
            <span className="btn-icon">➕</span>
            <span className="btn-text">新面试</span>
          </button>
        </div>

        {/* 中部：历史面试列表 */}
        <div className="sidebar-middle">
          <div className="sidebar-title">历史面试</div>
          <div className="interview-list">
            {conversations.map((conversation) => {
              const course = courseMap[conversation.id];
              const position = extractConversationTitle(conversation, course);
              const date = formatDate(conversation.createdAt);
              const progress = calculateProgress(conversation, course);
              const isActive = conversation.id === activeId;

              return (
                <div
                  key={conversation.id}
                  className={`interview-item ${isActive ? "active" : ""}`}
                  onClick={() => onSelect(conversation.id)}
                  title={`${position} - ${date}`}
                >
                  <div className="item-header">
                    <span className="item-position">{position}</span>
                    <span className="item-date">{date}</span>
                  </div>
                  <div className="item-progress">{progress}</div>
                </div>
              );
            })}

          </div>
        </div>

        {/* 底部：个人信息卡片 */}
        <div className="sidebar-bottom">
          <div className="user-card" onClick={onUserCardClick}>
            <div className="user-card-main">
              <div className="user-avatar">
                {user?.avatar ? (
                  <img src={user.avatar} alt={user.nickname} className="avatar-image" />
                ) : (
                  <span className="avatar-text">
                    {user?.nickname?.charAt(0)?.toUpperCase() || '👤'}
                  </span>
                )}
              </div>
              <div className="user-info">
                <div className="user-name">{user?.nickname || '用户'}</div>
                <div className="user-status">{user ? '已登录' : '未登录'}</div>
              </div>
            </div>
            <div className="user-card-actions">
              <button
                className="line-btn"
                type="button"
                title="设置"
                onClick={(e) => {
                  e.stopPropagation();
                  onSettingsClick();
                }}
              >
                ⚙
              </button>
              <button
                className="line-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  onThemeToggle();
                }}
                type="button"
                title="切换主题"
              >
                {theme === "dark" ? "🌙" : "☀"}
              </button>
              <button
                className="line-btn"
                type="button"
                title="清除本地缓存"
                onClick={(e) => {
                  e.stopPropagation();
                  onClearLocalCache();
                }}
              >
                🧹
              </button>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
