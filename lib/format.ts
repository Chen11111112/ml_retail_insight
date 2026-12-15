// 把數字變成好讀的文字（伺服器、瀏覽器都能用）
import type { FeatureName } from "@/lib/types";
import type { PathStep } from "@/lib/inference";

// £12,345
export function formatMoney(value: number): string {
  return `£${Math.round(value).toLocaleString("en-US")}`;
}

// 12,345；digits 是最多顯示幾位小數（12.0 會顯示成 12）
export function formatNumber(value: number, digits = 0): string {
  return value.toLocaleString("en-US", { maximumFractionDigits: digits });
}

// 0.723 → 72%
export function formatPercent(value: number, digits = 0): string {
  return `${(value * 100).toFixed(digits)}%`;
}

// ---------- 特徵的中文名稱與單位 ----------
export const FEATURE_LABELS: Record<FeatureName, string> = {
  Recency: "最近購買",
  Frequency: "訂單數",
  Monetary: "總消費",
  Tenure: "成為顧客",
};

// 依特徵加上單位，例如 Recency 200 → 「200 天」、Monetary 1500 → 「£1,500」
// digits：最多顯示幾位小數（決策樹的門檻常是 116.5 這種數字，要保留小數才不會誤導）
export function formatFeature(feature: FeatureName, value: number, digits = 0): string {
  if (feature === "Monetary") return `£${formatNumber(value, digits)}`;
  if (feature === "Frequency") return `${formatNumber(value, digits)} 筆`;
  return `${formatNumber(value, digits)} 天`;
}

// 決策路徑的一步寫成一句話，例如「最近購買 200 天 > 門檻 116.5 天 → 往右」
export function describeStep(step: PathStep): string {
  const label = FEATURE_LABELS[step.feature];
  const sign = step.direction === "left" ? "≤" : ">";
  const arrow = step.direction === "left" ? "往左" : "往右";
  return `${label} ${formatFeature(step.feature, step.value, 2)} ${sign} 門檻 ${formatFeature(step.feature, step.threshold, 2)} → ${arrow}`;
}

// ---------- 流失風險分級 ----------
export type RiskLevel = "high" | "medium" | "low";

export function riskLevel(prob: number): RiskLevel {
  if (prob >= 0.6) return "high";
  if (prob >= 0.3) return "medium";
  return "low";
}

export const RISK_LABELS: Record<RiskLevel, string> = {
  high: "高風險",
  medium: "中風險",
  low: "低風險",
};
