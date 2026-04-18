interface InterviewStatusProps {
  currentQuestion: number;
  totalQuestions: number;
  className?: string;
}

export function InterviewStatus({ currentQuestion, totalQuestions, className = "" }: InterviewStatusProps) {
  return (
    <div className={`interview-status-bar ${className}`}>
      <div className="status-progress">
        第{currentQuestion + 1}题 / 共{totalQuestions}题
      </div>
    </div>
  );
}
