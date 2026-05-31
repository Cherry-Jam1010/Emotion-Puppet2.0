import type { DiagnosisItem } from "../../lib/types";
import { formatTime, getProblemTypeLabel, getPriorityColor } from "../../lib/types";

interface PrescriptionCardProps {
  item: DiagnosisItem;
  onApply?: (item: DiagnosisItem) => void;
}

export default function PrescriptionCard({ item, onApply }: PrescriptionCardProps) {
  return (
    <div className={`prescription-card priority-${item.priority}`}>
      <div className="prescription-header">
        <span className="prescription-time">{formatTime(item.start)} - {formatTime(item.end)}</span>
        <span
          className="prescription-badge"
          style={{ background: getPriorityColor(item.priority) }}
        >
          {item.priority === "high" ? "高优先级" : item.priority === "medium" ? "中优先级" : "低优先级"}
        </span>
      </div>

      <div className="prescription-problem">
        <span className="problem-tag">{getProblemTypeLabel(item.problem_type as any)}</span>
        <span className="confidence">置信度 {Math.round(item.confidence * 100)}%</span>
      </div>

      <p className="prescription-diagnosis">{item.diagnosis}</p>

      <div className="prescription-evidence">
        <span className="evidence-title">证据</span>
        <ul className="evidence-list">
          {item.evidence.map((e, i) => (
            <li key={i}>{e}</li>
          ))}
        </ul>
      </div>

      <div className="prescription-action">
        <span className="action-label">修改动作</span>
        <p className="action-text">{item.edit_action}</p>
      </div>

      {onApply && (
        <button className="prescription-apply-btn" onClick={() => onApply(item)}>
          应用建议
        </button>
      )}
    </div>
  );
}
