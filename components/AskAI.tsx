// components/AskAI.tsx
"use client";
// 第六章：輸入問題 → 伺服器跑 Agent（LLM + 機器學習工具）→ 顯示回答與 AI 用過的工具
import { useActionState, useRef, useState } from "react";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { askAI } from "@/app/actions";
import ToolResult from "@/components/ToolResult";

// 範例問題：講義「測試：用問題清單驗收」裡的題目
const EXAMPLES = [
  "12346 這位顧客會流失嗎？為什麼？",
  "哪 5 位顧客最可能流失？",
  "最可能流失的那位顧客，該推薦他什麼？",
  "我們的顧客可以分成哪幾種？",
  "買了 85123A 的人還會買什麼？",
];

export default function AskAI() {
  const [result, formAction, pending] = useActionState(askAI, null);
  const [question, setQuestion] = useState("");
  const formRef = useRef<HTMLFormElement>(null);

  // Enter 送出、Shift + Enter 換行（中文輸入法選字時按的 Enter 不算）
  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      if (question.trim()) formRef.current?.requestSubmit();
    }
  }

  return (
    <div className="stack" style={{ gap: 20 }}>
      <form ref={formRef} action={formAction} className="ask-form">
        <label className="field-label" htmlFor="example">常見問題</label>
        {/* 選一題範例，填進下面的輸入框 */}
        <select id="example" value="" disabled={pending} onChange={(e) => setQuestion(e.target.value)}>
          <option value="" disabled>選擇常見問題…</option>
          {EXAMPLES.map((q) => <option key={q} value={q}>{q}</option>)}
        </select>

        <label className="field-label" htmlFor="question">你的問題</label>
        <textarea id="question" name="question" rows={3} placeholder="例如：哪些顧客最可能流失？"
          value={question} onChange={(e) => setQuestion(e.target.value)} onKeyDown={handleKeyDown} disabled={pending} />

        <div className="ask-foot">
          <small>Enter 送出，Shift + Enter 換行</small>
          <button className="button" disabled={pending || !question.trim()}>{pending ? "思考中…" : "問 AI"}</button>
        </div>
      </form>

      {pending && (
        <div className="card thinking" role="status">
          <span className="spinner" aria-hidden="true" />
          <span>AI 正在決定要用哪些模型、執行工具……（通常需要幾秒到半分鐘）</span>
        </div>
      )}

      {result && !pending && (
        <>
          <section className="card answer">
            <p className="answer-question">問：{result.question}</p>
            {/* LLM 的回答常用 Markdown（表格、粗體、條列），用 react-markdown 轉成畫面 */}
            <div className="answer-text">
              <Markdown remarkPlugins={[remarkGfm]}>{result.answer ?? ""}</Markdown>
            </div>
          </section>

          {/* 把 AI 用過的工具列出來，讓使用者可以檢查 */}
          <details className="trace" open>
            <summary>AI 用了 {result.trace.length} 個工具{result.trace.length > 0 && "（點開檢查每個數字的來源）"}</summary>
            <div className="stack">
              {result.trace.map((t, i) => (
                <ToolResult key={i} step={t} index={i} />
              ))}
            </div>
          </details>
        </>
      )}
    </div>
  );
}
