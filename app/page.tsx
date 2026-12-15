// app/page.tsx
import type { Metadata } from "next";
import AskAI from "@/components/AskAI";
import { NEEDS_DATABASE, tools } from "@/lib/tools";
import { hasDatabase } from "@/lib/db";

export const metadata: Metadata = { title: "問 AI" };

// 每次打開都重新檢查 data/retail.db（放進資料庫後不用重新 build）
export const dynamic = "force-dynamic";

export default function AskPage() {
  const database = hasDatabase(); // 有沒有第五章的 data/retail.db

  return (
    <div className="narrow">
      <header className="page-header">
        <p className="eyebrow">HyC · ML × LLM</p>
        <h1>顧客洞察 AI</h1>
        <p>LLM 不會算，但它知道該打電話給誰：用中文發問，它會決定要跑哪個機器學習模型，再把結果寫成回答。</p>
      </header>

      <AskAI />

      <section className="card">
        <div className="card-header">
          <h2>AI 能用的工具</h2>
          <p>{tools.length} 個</p>
        </div>
        <ul className="tool-list">
          {tools.map(({ function: fn }) => {
            const locked = NEEDS_DATABASE.includes(fn.name) && !database;
            return (
              <li key={fn.name} className={locked ? "locked" : undefined}>
                <code>{fn.name}</code>
                <small>{fn.description}</small>
                {locked && <span className="badge">需要 retail.db</span>}
              </li>
            );
          })}
        </ul>
        <p className="small muted" style={{ marginTop: 14 }}>
          {database
            ? "已讀到 data/retail.db，5 個工具都能用"
            : "還沒有 data/retail.db：只有商品與族群的工具能用（匯出方式見 docs/data-export.md）"}
        </p>
      </section>
    </div>
  );
}
