import { useState } from "react";

const SURVEY_QUESTIONS = [
  {
    id: "q1",
    question: "你最想继续看的地方是哪里？（大概时间段）",
    placeholder: "例如：2分钟到3分钟之间",
  },
  {
    id: "q2",
    question: "你最想划走的地方是哪里？（大概时间段）",
    placeholder: "例如：开头30秒",
  },
  {
    id: "q3",
    question: "你觉得这个视频最应该改哪里？",
    placeholder: "例如：开头太快了，或者中间有点无聊",
  },
];

interface EndSurveyProps {
  onSubmit: (answers: Record<string, string>) => void;
}

export default function EndSurvey({ onSubmit }: EndSurveyProps) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);

  function handleChange(id: string, value: string) {
    setAnswers((prev) => ({ ...prev, [id]: value }));
  }

  function handleSubmit() {
    if (Object.keys(answers).length < SURVEY_QUESTIONS.length) {
      alert("请回答所有问题");
      return;
    }
    setSubmitted(true);
    onSubmit(answers);
  }

  if (submitted) {
    return (
      <div className="end-survey-thanks">
        <div className="thanks-icon">✅</div>
        <h2>感谢你的反馈！</h2>
        <p>你的意见会帮助创作者做出更好的视频</p>
      </div>
    );
  }

  return (
    <div className="end-survey">
      <h2 className="survey-title">最后几个问题</h2>
      <p className="survey-subtitle">帮助创作者了解你的真实感受</p>
      <div className="survey-questions">
        {SURVEY_QUESTIONS.map((q) => (
          <div key={q.id} className="survey-question-item">
            <label className="survey-question-label" htmlFor={q.id}>
              {q.question}
            </label>
            <textarea
              id={q.id}
              className="survey-textarea"
              placeholder={q.placeholder}
              value={answers[q.id] || ""}
              onChange={(e) => handleChange(q.id, e.target.value)}
              rows={3}
            />
          </div>
        ))}
      </div>
      <button className="survey-submit-btn" onClick={handleSubmit}>
        提交反馈
      </button>
    </div>
  );
}
