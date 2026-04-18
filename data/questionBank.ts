import { InterviewQuestion } from "@/types/interview";

export const questionBank: InterviewQuestion[] = [
  {
    id: "java-1",
    roleId: "java_backend",
    category: "技术知识",
    question: "请解释 Java 内存模型中堆、栈、方法区的区别，并说明常见 OOM 场景。",
    expectedKeywords: ["堆", "栈", "方法区", "GC", "内存泄漏", "线程"],
    excellentAnswer:
      "区分各区域职责，结合线程私有与共享内存，举例 OOM 类型并给出排查思路如堆转储与 MAT 分析。"
  },
  {
    id: "java-2",
    roleId: "java_backend",
    category: "项目深挖",
    question: "你在项目中如何设计高并发下的下单接口，如何保证幂等性与一致性？",
    expectedKeywords: ["幂等", "分布式锁", "消息队列", "事务", "补偿", "库存"],
    excellentAnswer:
      "从接口防重、库存扣减原子性、异步最终一致性、异常补偿与监控告警构建完整链路。"
  },
  {
    id: "java-3",
    roleId: "java_backend",
    category: "场景题",
    question: "线上接口 RT 突增并伴随 5xx，你会如何分阶段定位与恢复服务？",
    expectedKeywords: ["监控", "日志", "链路追踪", "回滚", "限流", "熔断"],
    excellentAnswer:
      "先止血再定位，结合指标、日志、链路与变更记录，逐层缩小范围并给出恢复和复盘方案。"
  },
  {
    id: "java-4",
    roleId: "java_backend",
    category: "行为题",
    question: "描述一次你推动复杂技术方案落地的经历，如何协调多团队达成一致？",
    expectedKeywords: ["沟通", "目标", "风险", "推进", "复盘", "协同"],
    excellentAnswer:
      "结构化阐述背景、目标、冲突、行动和结果，并体现跨团队影响力与复盘能力。"
  },
  {
    id: "fe-1",
    roleId: "web_frontend",
    category: "技术知识",
    question: "请说明 React 状态更新机制与渲染优化策略，如何避免不必要重渲染？",
    expectedKeywords: ["批处理", "memo", "useMemo", "useCallback", "key", "虚拟DOM"],
    excellentAnswer:
      "能解释渲染触发与对比过程，结合组件拆分、缓存与列表 key 设计给出优化方案。"
  },
  {
    id: "fe-2",
    roleId: "web_frontend",
    category: "项目深挖",
    question: "你如何设计一个可扩展的前端权限系统，兼顾菜单、按钮与路由控制？",
    expectedKeywords: ["RBAC", "路由守卫", "动态菜单", "指令", "缓存", "降级"],
    excellentAnswer:
      "从权限模型、前后端职责边界、动态路由注入与异常降级策略全面说明。"
  },
  {
    id: "fe-3",
    roleId: "web_frontend",
    category: "场景题",
    question: "首屏加载慢且 Lighthouse 分数低，你会如何制定优化计划？",
    expectedKeywords: ["代码分割", "图片优化", "缓存", "SSR", "预加载", "埋点"],
    excellentAnswer:
      "先量化瓶颈，再分资源、渲染与网络层制定优化，并建立持续性能监控闭环。"
  },
  {
    id: "fe-4",
    roleId: "web_frontend",
    category: "行为题",
    question: "面对需求频繁变更，你如何保证交付质量与团队协作效率？",
    expectedKeywords: ["优先级", "评审", "拆分", "沟通", "风险", "回顾"],
    excellentAnswer:
      "体现需求管理、风险前置、透明沟通与质量保障机制，强调可复用流程。"
  }
];
