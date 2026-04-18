import { KnowledgeItem } from "@/types/interview";

export const knowledgeBase: KnowledgeItem[] = [
  {
    id: "java-k1",
    roleId: "java_backend",
    topic: "Java 并发与线程安全",
    points: [
      "线程模型与锁机制",
      "volatile 与 happens-before",
      "线程池参数与拒绝策略",
      "并发容器与原子类适用边界"
    ],
    commonPitfalls: ["只讲理论不结合业务", "忽略线程池监控与容量规划"]
  },
  {
    id: "java-k2",
    roleId: "java_backend",
    topic: "分布式一致性与高可用",
    points: ["CAP 权衡", "幂等设计", "消息可靠投递", "重试与补偿策略"],
    commonPitfalls: ["把分布式事务等同于强一致", "缺少失败场景演练"]
  },
  {
    id: "fe-k1",
    roleId: "web_frontend",
    topic: "React 工程化与性能优化",
    points: ["状态管理分层", "组件边界设计", "渲染性能剖析", "包体积优化"],
    commonPitfalls: ["过度抽象导致维护成本升高", "只做静态优化不做运行时观测"]
  },
  {
    id: "fe-k2",
    roleId: "web_frontend",
    topic: "前端稳定性与质量保障",
    points: ["错误监控", "灰度发布", "自动化测试策略", "可观测性指标体系"],
    commonPitfalls: ["没有回滚预案", "缺少关键路径告警与SLA目标"]
  }
];
