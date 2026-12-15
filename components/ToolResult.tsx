// 把 AI 呼叫的一個工具與拿到的結果畫成卡片，讓使用者檢查回答裡的數字是不是來自模型
// （瀏覽器端元件：只用到 lib/format、lib/types 這些不碰資料庫的模組）
import Link from "next/link";
import type { TraceStep } from "@/lib/agent";
import type { PathStep } from "@/lib/inference";
import type { Features, FeatureName, Item } from "@/lib/types";
import { FEATURE_LABELS, formatFeature, formatMoney, formatPercent } from "@/lib/format";
import { DecisionPath, RiskBadge } from "@/components/Risk";

// 每個工具的中文名稱，以及背後是哪一個模型
export const TOOL_INFO: Record<string, { label: string; model: string }> = {
  get_customer_profile: { label: "查詢顧客檔案", model: "K-means 分群 + 決策樹" },
  list_high_risk_customers: { label: "找出最可能流失的顧客", model: "決策樹" },
  recommend_products: { label: "推薦商品給顧客", model: "協同過濾" },
  find_similar_products: { label: "買了這個的人也買了", model: "協同過濾" },
  get_segment_summary: { label: "族群總覽", model: "K-means 分群" },
};

export default function ToolResult({ step, index }: { step: TraceStep; index: number }) {
  const info = TOOL_INFO[step.tool] ?? { label: step.tool, model: "" };
  const args = Object.entries(step.args).map(([k, v]) => `${k}: ${JSON.stringify(v)}`).join(", ");

  return (
    <article className="tool-card">
      <header className="tool-head">
        <span className="tool-index">{index + 1}</span>
        <div>
          <strong>{info.label}</strong>
          <code className="tool-call">{step.tool}({args})</code>
        </div>
        {info.model && <span className="badge">{info.model}</span>}
      </header>

      <ResultBody step={step} />

      <details className="tool-raw">
        <summary>LLM 實際拿到的 JSON</summary>
        <pre>{JSON.stringify(step.result, null, 2)}</pre>
      </details>
    </article>
  );
}

// ---------- 依工具種類畫出結果 ----------
function ResultBody({ step }: { step: TraceStep }) {
  const result = step.result as any;
  // 查不到資料時，工具回傳 { error } 或 { ok: false, message }
  if (result?.error || result?.ok === false) {
    return <p className="callout">{result.error ?? result.message}</p>;
  }
  switch (step.tool) {
    case "get_customer_profile":
      return <CustomerProfile profile={result} />;
    case "list_high_risk_customers":
      return <HighRiskTable rows={result} />;
    case "recommend_products":
      return <ItemList items={result.recommendations} />;
    case "find_similar_products":
      return (
        <>
          <p className="small muted">
            商品：<Link href={`/products/${result.code}`}>{result.name}</Link>
            {result.coldStart && "（冷啟動：沒有相似商品資料，改用熱門商品）"}
          </p>
          <ItemList items={result.similar} />
        </>
      );
    case "get_segment_summary":
      return <SegmentTable rows={result} />;
    default:
      return null;
  }
}

const FEATURE_ORDER: FeatureName[] = ["Recency", "Frequency", "Monetary", "Tenure"];

type Profile = {
  customerId: string;
  features: Features;
  segment: { id: number; name: string };
  churn: { prob: number; path: PathStep[] };
};

function CustomerProfile({ profile }: { profile: Profile }) {
  return (
    <div className="stack">
      <div className="row-between" style={{ justifyContent: "flex-start" }}>
        <Link href={`/customers/${profile.customerId}`}><strong>顧客 {profile.customerId}</strong></Link>
        <span className="badge badge-primary">{profile.segment.name}</span>
        <RiskBadge prob={profile.churn.prob} />
        <span className="small">流失機率 <strong>{formatPercent(profile.churn.prob)}</strong></span>
      </div>
      <div className="mini-stats">
        {FEATURE_ORDER.map((key) => (
          <div className="mini-stat" key={key}>
            <span className="stat-label">{FEATURE_LABELS[key]}</span>
            <strong>{formatFeature(key, profile.features[key])}</strong>
          </div>
        ))}
      </div>
      <DecisionPath path={profile.churn.path} prob={profile.churn.prob} />
    </div>
  );
}

function HighRiskTable({ rows }: { rows: { customerId: string; churnProb: number }[] }) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr><th>顧客</th><th className="num">流失機率</th><th>風險</th></tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.customerId}>
              <td><Link href={`/customers/${r.customerId}`}>{r.customerId}</Link></td>
              <td className="num">{formatPercent(r.churnProb)}</td>
              <td><RiskBadge prob={r.churnProb} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ItemList({ items }: { items: Item[] }) {
  return (
    <ol className="item-list">
      {items.map((item, i) => (
        <li key={item.code}>
          <span className="item-rank">{i + 1}</span>
          <span className="item-main">
            <Link href={`/products/${item.code}`}>{item.name.trim()}</Link>
            {item.reason && <small>{item.reason}</small>}
          </span>
          {item.score !== undefined && <span className="small muted">分數 {item.score}</span>}
        </li>
      ))}
    </ol>
  );
}

type SegmentRow = {
  id: number; name: string; customers: number | null;
  typicalRecencyDays: number; typicalFrequency: number; typicalMonetary: number;
};

function SegmentTable({ rows }: { rows: SegmentRow[] }) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>族群</th><th className="num">人數</th><th className="num">最近購買</th>
            <th className="num">訂單數</th><th className="num">總消費</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((s) => (
            <tr key={s.id}>
              <td>{s.name}</td>
              <td className="num">{s.customers ?? "—"}</td>
              <td className="num">{s.typicalRecencyDays} 天</td>
              <td className="num">{s.typicalFrequency} 筆</td>
              <td className="num">{formatMoney(s.typicalMonetary)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="small muted" style={{ marginTop: 6 }}>最近購買、訂單數、總消費是每一群的中心點（典型顧客）。</p>
    </div>
  );
}
