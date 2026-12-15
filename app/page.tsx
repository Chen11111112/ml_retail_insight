// app/page.tsx
import type { Metadata } from "next";
import AskAI from "@/components/AskAI";

export const metadata: Metadata = { title: "Retail Insight" };

// 每次打開都重新檢查 data/retail.db（導覽列的 Tool Calling 會顯示；放進資料庫後不用重新 build）
export const dynamic = "force-dynamic";

export default function AskPage() {
  return (
    <div className="narrow">
      <header className="page-header">
        <p className="eyebrow">HyC · ML × LLM</p>
        <h1>CI & RecSys 助理</h1>
        <p>用中文發問，LLM會決定要跑哪個機器學習模型，再把結果寫成回答。</p>
      </header>

      <AskAI />
    </div>
  );
}
