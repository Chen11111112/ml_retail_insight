// app/actions.ts
"use server";
// "use server"：這個檔案裡的函式只會在伺服器上執行，瀏覽器只拿得到最後的結果
import { getCustomerFeatures, getCustomerItems, hasDatabase } from "@/lib/db";
import { assignSegment, predictChurn } from "@/lib/inference";
import { recommendForCustomer } from "@/lib/customer-recommend";
import { runAgent } from "@/lib/agent";

// ---------- 第五章：即時推論，把一位顧客的分析串起來 ----------
// 顧客檔案頁會用它；第六章的 get_customer_profile 工具也是呼叫它
export async function analyzeCustomer(customerId: string) {
  if (!hasDatabase()) return { ok: false as const, message: "還沒有 data/retail.db（第五章匯出）" };

  // TODO(第五章)：1. 撈資料、算特徵
  const features = getCustomerFeatures(customerId);
  if (!features) return { ok: false as const, message: `查無顧客 ${customerId}` };

  // TODO(第五章)：2. 推論：分群、流失風險、推薦
  const segment = assignSegment(features);
  const churn = predictChurn(features);
  const recommendations = recommendForCustomer(getCustomerItems(customerId));

  return { ok: true as const, customerId, features, segment, churn, recommendations };
}

// ---------- 第六章：問 AI ----------
export async function askAI(_prev: unknown, formData: FormData) {
  const question = String(formData.get("question") ?? "").trim();
  if (!question) return null;
  try {
    // TODO(第六章)：呼叫 Agent，回傳問題、回答與工具紀錄
    const { answer, trace } = await runAgent(question);
    return { question, answer, trace };
  } catch (error) {
    // 連不上 LLM（網址錯誤、網路斷線）等錯誤，不要讓整個頁面壞掉
    const reason = error instanceof Error ? error.message : String(error);
    return { question, answer: `發生錯誤：${reason}（連線問題請檢查 .env.local 的 LLM_BASE_URL）`, trace: [] };
  }
}
