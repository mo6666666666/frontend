import { knowledgeBase } from "@/data/knowledgeBase";
import { RoleId } from "@/types/interview";

interface KnowledgePanelProps {
  roleId: RoleId;
  remoteItems?: Array<{ id: string; topic: string; points: string[]; commonPitfalls: string[] }>;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
}

export function KnowledgePanel({ roleId, remoteItems, loading, error, onRetry }: KnowledgePanelProps) {
  const list = remoteItems && remoteItems.length > 0 ? remoteItems : knowledgeBase.filter((item) => item.roleId === roleId);
  return (
    <section className="panel knowledge-panel">
      <h3>岗位知识库（RAG 基础）</h3>
      {loading ? <p className="panel-status">知识库加载中...</p> : null}
      {error ? (
        <div className="panel-error">
          <span>{error}</span>
          {onRetry ? (
            <button type="button" onClick={onRetry}>
              重试
            </button>
          ) : null}
        </div>
      ) : null}
      {list.map((item) => (
        <article key={item.id}>
          <h4>{item.topic}</h4>
          <ul>
            {item.points.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
          <p>常见误区：{item.commonPitfalls.join("；")}</p>
        </article>
      ))}
    </section>
  );
}
