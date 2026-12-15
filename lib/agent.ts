// lib/agent.ts
// 第六章：Agent 迴圈 —— 問 LLM、執行它要的工具、再問一次，直到它可以回答
// 連線設定放在 .env.local：LLM_BASE_URL、LLM_API_KEY、LLM_MODEL（任何 OpenAI 相容、支援 tools 的 API）
import { tools, runTool } from "@/lib/tools";

const MAX_STEPS = 5;

// 護欄：第一道寫在 system prompt 裡（但它只是「請求」，不是「保證」）
const SYSTEM_PROMPT = `你是電商顧客分析助理，用繁體中文回答。

規則：
1. 所有數字（流失機率、金額、天數、族群）都必須來自工具的回傳結果，不可以自己推測或估算。
2. 工具查不到資料時，直接說查不到，不要編造。
3. 解釋流失風險時，根據決策路徑說明原因。
4. 資料只到 2011/12/09，「今天」以 2011/12/10 計算。
5. 只回答與顧客分析有關的問題，其他問題禮貌地拒絕。`;

// AI 用過的一個工具：名稱、參數、拿到的結果
export type TraceStep = { tool: string; args: Record<string, unknown>; result: unknown };

export async function runAgent(question: string) {
  const messages: any[] = [
    { role: "system", content: SYSTEM_PROMPT },   // 見上面的「護欄」
    { role: "user", content: question },
  ];
  const trace: TraceStep[] = [];   // 記下 AI 用過的工具

  if (!process.env.LLM_BASE_URL || !process.env.LLM_MODEL) {
    return { answer: "還沒有設定 LLM：請在 .env.local 填入 LLM_BASE_URL、LLM_API_KEY、LLM_MODEL，再重新啟動 npm run dev。", trace };
  }

  for (let step = 0; step < MAX_STEPS; step++) {
    // TODO(第六章)：1. 把對話與工具清單送給 LLM
    const res = await fetch(`${process.env.LLM_BASE_URL}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.LLM_API_KEY}`,
      },
      body: JSON.stringify({ model: process.env.LLM_MODEL, messages, tools }),
    });
    const data = await res.json();
    if (!res.ok) {
      // 常見原因：金鑰錯誤、模型名稱打錯（可以用 GET /v1/models 查有哪些模型）
      return { answer: `LLM 回傳錯誤（${res.status}）：${data.error?.message ?? "請檢查 .env.local 的設定"}`, trace };
    }
    const message = data.choices[0].message;
    messages.push(message);

    // TODO(第六章)：2. 沒有要求工具，代表 LLM 已經可以回答
    if (!message.tool_calls?.length) return { answer: message.content, trace };

    // TODO(第六章)：3. 執行每一個工具，把結果加進對話
    for (const call of message.tool_calls) {
      const args = JSON.parse(call.function.arguments || "{}");
      // 工具出錯時（例如第五章的 SQL 還沒寫完），把錯誤當成結果交給 LLM，讓它照實告訴使用者
      const result = await runTool(call.function.name, args).catch((e) => ({ error: `工具執行失敗：${e.message}` }));
      trace.push({ tool: call.function.name, args, result });
      messages.push({ role: "tool", tool_call_id: call.id, content: JSON.stringify(result) });
    }
  }
  return { answer: "這個問題比較複雜，請試著拆成幾個小問題。", trace };
}
