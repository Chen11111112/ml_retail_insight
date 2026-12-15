// 流失風險的顯示元件（伺服器端、瀏覽器端都能用）
// 顏色區分：高（紅）、中（黃）、低（綠），並一定附上文字，不只靠顏色
import type { PathStep } from "@/lib/inference";
import { describeStep, formatPercent, RISK_LABELS, riskLevel } from "@/lib/format";

export function RiskBadge({ prob }: { prob: number }) {
  const level = riskLevel(prob);
  return (
    <span className={`badge risk-${level}`}>
      <span className="dot" aria-hidden="true" />
      {RISK_LABELS[level]}
    </span>
  );
}

// 大數字 + 進度條
export function RiskMeter({ prob }: { prob: number }) {
  const level = riskLevel(prob);
  return (
    <div>
      <div className="row-between">
        <span className="risk-number">{formatPercent(prob)}</span>
        <RiskBadge prob={prob} />
      </div>
      <div className={`meter meter-${level}`} role="img" aria-label={`流失機率 ${formatPercent(prob)}`}>
        <span style={{ width: formatPercent(prob) }} />
      </div>
    </div>
  );
}

// 決策路徑：列出樹走過的每一題，最後一列是走到的葉節點
export function DecisionPath({ path, prob }: { path: PathStep[]; prob: number }) {
  return (
    <ol className="path">
      {path.map((step, i) => (
        <li key={i}>{describeStep(step)}</li>
      ))}
      <li className="leaf">走到葉節點：流失機率 {formatPercent(prob)}</li>
    </ol>
  );
}
