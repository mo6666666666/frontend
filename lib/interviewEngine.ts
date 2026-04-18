import { questionBank } from "@/data/questionBank";
import {
  ChatMessage,
  ContentMetrics,
  ExpressionMetrics,
  InterviewQuestion,
  InterviewReport,
  RoleId
} from "@/types/interview";

const scoreCap = (value: number) => Math.max(0, Math.min(100, value));

export function getRoleName(roleId: RoleId): string {
  return roleId === "java_backend" ? "Java后端工程师" : "Web前端工程师";
}

export function getQuestionsByRole(roleId: RoleId): InterviewQuestion[] {
  return questionBank.filter((item) => item.roleId === roleId);
}

export function buildInterviewerReply(
  roleId: RoleId,
  userText: string,
  askedQuestionIds: string[]
): { reply: string; questionId?: string } {
  const warmTransitions = [
    "我听明白了。",
    "这个点说得挺清楚。",
    "我大概抓到你的思路了。",
    "你这段回答里有个细节让我有点在意。",
    "我想顺着你刚才的思路再往下走一步。",
  ];
  const pick = (list: string[]) => list[Math.floor(Math.random() * list.length)];

  const questions = getQuestionsByRole(roleId);
  const answeredSet = new Set(askedQuestionIds);
  const currentQuestion =
    askedQuestionIds.length > 0
      ? questions.find((q) => q.id === askedQuestionIds[askedQuestionIds.length - 1])
      : undefined;

  if (!currentQuestion) {
    const first = questions[0];
    return {
      reply: `${pick(warmTransitions)}我们从一个基础但很关键的问题开始：${first.question}`,
      questionId: first.id
    };
  }

  const matched = currentQuestion.expectedKeywords.filter((keyword) =>
    userText.toLowerCase().includes(keyword.toLowerCase())
  ).length;
  const ratio = matched / Math.max(currentQuestion.expectedKeywords.length, 1);

  if (ratio < 0.3) {
    return {
      reply: `${pick(warmTransitions)}我需要你把它说得更“落地”一点：如果放到真实项目里，你会怎么做？你会用什么指标/信号判断做得对不对？`
    };
  }

  const nextQuestion = questions.find((q) => !answeredSet.has(q.id));
  if (!nextQuestion) {
    return {
      reply: `${pick(warmTransitions)}这轮先到这里。你可以点击“生成评估报告”查看多维分析结果。`
    };
  }

  return {
    reply: `${pick(warmTransitions)}我们继续下一题（${nextQuestion.category}）：${nextQuestion.question}`,
    questionId: nextQuestion.id
  };
}

function analyzeContent(roleId: RoleId, messages: ChatMessage[]): ContentMetrics {
  const userAnswers = messages
    .filter((m) => m.role === "user")
    .map((m) => m.content)
    .join(" ");
  const questions = getQuestionsByRole(roleId);
  const totalKeywords = questions.flatMap((q) => q.expectedKeywords);
  const matched = totalKeywords.filter((keyword) =>
    userAnswers.toLowerCase().includes(keyword.toLowerCase())
  ).length;
  const base = (matched / Math.max(totalKeywords.length, 1)) * 100;
  return {
    technicalAccuracy: scoreCap(base + 15),
    depth: scoreCap(base + 8),
    logic: scoreCap(base + 12),
    roleMatch: scoreCap(base + 10)
  };
}

function analyzeExpression(messages: ChatMessage[]): ExpressionMetrics {
  const userAnswers = messages.filter((m) => m.role === "user");
  if (userAnswers.length === 0) {
    return { speechRate: 0, clarity: 0, confidence: 0 };
  }
  const totalChars = userAnswers.reduce((sum, answer) => sum + answer.content.length, 0);
  const durationMinutes =
    (userAnswers[userAnswers.length - 1].timestamp - userAnswers[0].timestamp) / 60000 || 1;
  const speechRate = Math.round(totalChars / durationMinutes);
  const clarity = scoreCap(55 + Math.min(35, totalChars / 30));
  const confidentTokens = ["我主导", "落地", "优化", "负责", "闭环", "复盘"];
  const confidenceHit = confidentTokens.filter((token) =>
    userAnswers.some((answer) => answer.content.includes(token))
  ).length;
  const confidence = scoreCap(50 + confidenceHit * 8);
  return { speechRate, clarity, confidence };
}

export function generateReport(roleId: RoleId, messages: ChatMessage[]): InterviewReport {
  const content = analyzeContent(roleId, messages);
  const expression = analyzeExpression(messages);
  const totalScore = Math.round(
    content.technicalAccuracy * 0.3 +
      content.depth * 0.2 +
      content.logic * 0.2 +
      content.roleMatch * 0.15 +
      expression.clarity * 0.1 +
      expression.confidence * 0.05
  );
  const highlights = [
    "回答覆盖了岗位核心知识点",
    "能够结合项目场景进行说明",
    "整体表达结构较清晰"
  ];
  const weaknesses = [
    "可进一步补充关键指标与量化结果",
    "复杂故障场景的止损策略描述不够具体"
  ];
  const suggestions = [
    "每道题采用“背景-方案-结果-复盘”结构回答",
    "补充性能、稳定性、成本等量化指标",
    "针对追问准备 2-3 个真实项目案例"
  ];
  return { content, expression, totalScore, highlights, weaknesses, suggestions };
}
