import { InterviewReport } from "@/types/interview";

interface ReportPanelProps {
  report: InterviewReport | null;
}

export function ReportPanel({ report }: ReportPanelProps) {
  return (
    <section className="panel report-panel">
      <h3>面试表现多维分析</h3>
      {!report ? <p>完成多轮问答后可生成结构化评估报告。</p> : null}
      {report ? (
        <div className="report-grid">
          <div className="score-card">
            <strong>{report.totalScore}</strong>
            <span>综合得分</span>
          </div>
          <div className="metrics">
            <p>技术正确性：{report.content.technicalAccuracy}</p>
            <p>知识深度：{report.content.depth}</p>
            <p>逻辑严谨性：{report.content.logic}</p>
            <p>岗位匹配度：{report.content.roleMatch}</p>
            <p>语速（字/分钟）：{report.expression.speechRate}</p>
            <p>清晰度：{report.expression.clarity}</p>
            <p>自信度：{report.expression.confidence}</p>
          </div>
          <div>
            <h4>亮点</h4>
            <ul>
              {report.highlights.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
          <div>
            <h4>不足</h4>
            <ul>
              {report.weaknesses.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
          <div>
            <h4>改进建议</h4>
            <ul>
              {report.suggestions.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </div>
      ) : null}
    </section>
  );
}
