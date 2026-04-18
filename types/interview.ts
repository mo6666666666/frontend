export type ThemeMode = "light" | "dark";

export type AuthMode = "login" | "register";
export type RegisterMethod = "email" | "phone";

export type RoleId = "java_backend" | "web_frontend";

export type QuestionCategory =
  | "技术知识"
  | "项目深挖"
  | "场景题"
  | "行为题";

export interface InterviewQuestion {
  id: string;
  roleId: RoleId;
  category: QuestionCategory;
  question: string;
  expectedKeywords: string[];
  excellentAnswer: string;
}

export interface KnowledgeItem {
  id: string;
  roleId: RoleId;
  topic: string;
  points: string[];
  commonPitfalls: string[];
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  timestamp: number;
  loading?: boolean;
}

export interface Conversation {
  id: string;
  title: string;
  roleId: RoleId;
  createdAt: number;
  updatedAt: number;
  messages: ChatMessage[];
}

export interface ExpressionMetrics {
  speechRate: number;
  clarity: number;
  confidence: number;
}

export interface ContentMetrics {
  technicalAccuracy: number;
  depth: number;
  logic: number;
  roleMatch: number;
}

export interface InterviewReport {
  content: ContentMetrics;
  expression: ExpressionMetrics;
  highlights: string[];
  weaknesses: string[];
  suggestions: string[];
  totalScore: number;
}

export interface User {
  id: string;
  email?: string;
  phone?: string;
  nickname: string;
  avatar?: string;
  createdAt: number;
  updatedAt: number;
}

export interface UserUpdatePayload {
  nickname?: string;
  avatar?: string;
}

