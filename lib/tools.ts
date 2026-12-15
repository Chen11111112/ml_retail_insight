// lib/tools.ts
// 第六章：把第三～五章的機器學習函式，包成 LLM 能用的「工具」
// LLM 看不到這些程式碼，只看得到每個工具的名稱、說明（description）與參數格式
import { analyzeCustomer } from "@/app/actions";
import { customerExists, getAllCustomerFeatures, getCustomerItems, hasDatabase } from "@/lib/db";
import { assignSegment, predictChurn, segmentCenters } from "@/lib/inference";
import { getSimilar } from "@/lib/recommend";
import { recommendForCustomer } from "@/lib/customer-recommend";
import { getProductName, hasSimilarItems } from "@/lib/products";

export const tools = [
  {
    type: "function",
    function: {
      name: "get_customer_profile",
      description: "查詢一位顧客的 RFM、所屬族群、流失機率，以及決策樹的判斷路徑。",
      parameters: {
        type: "object",
        properties: { customer_id: { type: "string", description: "顧客編號，例如 12346" } },
        required: ["customer_id"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "list_high_risk_customers",
      description: "列出流失機率最高的顧客，可以指定人數。",
      parameters: {
        type: "object",
        properties: { limit: { type: "integer", description: "要列出幾位，預設 10，最多 50" } },
      },
    },
  },
  // TODO(第六章)：照同樣的格式，完成 recommend_products、find_similar_products、get_segment_summary
  {
    type: "function",
    function: {
      name: "recommend_products",
      description:
        "依照一位顧客買過的商品（協同過濾），推薦 5 個他可能會買的商品。問「該推薦這位顧客什麼」時使用。",
      parameters: {
        type: "object",
        properties: { customer_id: { type: "string", description: "顧客編號，例如 12346" } },
        required: ["customer_id"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "find_similar_products",
      description:
        "查詢「買了這個商品的人，也常買哪些商品」。需要商品編號（StockCode，例如 85123A），不是顧客編號。",
      parameters: {
        type: "object",
        properties: { stock_code: { type: "string", description: "商品編號，例如 85123A" } },
        required: ["stock_code"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_segment_summary",
      description:
        "列出 K-means 分出的所有顧客族群，以及每一群典型顧客（中心點）的最近購買天數、訂單數、總消費與人數。問「我們有哪幾種顧客」時使用。",
      parameters: { type: "object", properties: {} },
    },
  },
];

// 這些工具要查顧客的交易紀錄，沒有 data/retail.db 就不能用
export const NEEDS_DATABASE = ["get_customer_profile", "list_high_risk_customers", "recommend_products"];

// LLM 要求執行工具時，由這個函式分派到真正的程式
export async function runTool(name: string, args: Record<string, unknown>) {
  if (NEEDS_DATABASE.includes(name) && !hasDatabase()) {
    return { error: "還沒有 data/retail.db，無法查詢顧客資料（第五章匯出）" };
  }
  switch (name) {
    case "get_customer_profile":
      return analyzeCustomer(String(args.customer_id));
    case "list_high_risk_customers":
      return listHighRiskCustomers(Math.min(Number(args.limit ?? 10), 50));
    // TODO(第六章)：其他工具
    case "recommend_products":
      return recommendProducts(String(args.customer_id));
    case "find_similar_products":
      return findSimilarProducts(String(args.stock_code));
    case "get_segment_summary":
      return getSegmentSummary();
    default:
      return { error: `未知的工具：${name}` };
  }
}

// 對所有顧客跑一次決策樹，取流失機率最高的幾位
function listHighRiskCustomers(limit: number) {
  return getAllCustomerFeatures()                                  // lib/db.ts：GROUP BY CustomerID 算出所有人的 RFM
    .map((c) => ({ customerId: c.customerId, churnProb: predictChurn(c.features).prob }))
    .sort((a, b) => b.churnProb - a.churnProb)
    .slice(0, limit);
}

// 第四章的協同過濾：用這位顧客買過的商品投票
function recommendProducts(customerId: string) {
  if (!customerExists(customerId)) return { error: `查無顧客 ${customerId}` };
  return { customerId, recommendations: recommendForCustomer(getCustomerItems(customerId)) };
}

// 第四章的「買了這個的人也買了」；查不到這個商品時（冷啟動）會退回熱門商品
function findSimilarProducts(code: string) {
  const name = getProductName(code);
  if (!name) return { error: `查無商品 ${code}` };
  return { code, name, coldStart: !hasSimilarItems(code), similar: getSimilar(code) };
}

// 第三章的分群結果：每一群的中心點（換回原本的單位）；有資料庫時順便算出每一群幾個人
function getSegmentSummary() {
  const counts = new Map<number, number>();
  for (const c of getAllCustomerFeatures()) {
    const id = assignSegment(c.features).id;
    counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  return segmentCenters().map((s) => ({
    id: s.id,
    name: s.name,
    typicalRecencyDays: Math.round(s.center.Recency ?? 0),
    typicalFrequency: Math.round(s.center.Frequency ?? 0),
    typicalMonetary: Math.round(s.center.Monetary ?? 0),
    customers: hasDatabase() ? (counts.get(s.id) ?? 0) : null, // 沒有資料庫時不知道人數
  }));
}
