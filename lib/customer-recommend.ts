// 「猜你喜歡」：推薦給特定顧客（講義第四章 Python 的 recommend()，改寫成 TypeScript）
// Colab 裡是用整張相似度矩陣投票；網站只有 similar_items.json（每個商品最相似的 5 個），
// 所以這裡用「每個買過的商品，替它的 5 個相似商品投票」來近似
import similar from "@/data/similar_items.json";
import { getPopular } from "@/lib/recommend";
import { getProductName, hasSimilarItems } from "@/lib/products";
import type { Item, SimilarItems } from "@/lib/types";

const similarMap = similar as SimilarItems;

// 冷啟動：顧客買過的商品，沒有一個在相似商品表裡（包含完全沒有購買紀錄）
export function isColdStart(bought: string[]): boolean {
  return !bought.some(hasSimilarItems);
}

// 冷啟動時的推薦：熱門商品，並附上理由
function popularFallback(bought: string[], n: number): Item[] {
  const owned = new Set(bought);
  return getPopular(n + bought.length)
    .filter((item) => !owned.has(item.code)) // 跟 recommend_popular() 一樣，拿掉已經買過的
    .slice(0, n)
    .map((item) => ({ ...item, reason: "還沒有足夠的購買紀錄，先推薦熱門商品" }));
}

export function recommendForCustomer(bought: string[], n = 5): Item[] {
  if (bought.length === 0) return popularFallback(bought, n); // 沒有購買紀錄：退回熱門推薦

  // TODO(第五章)：每個買過的商品都替相似商品投票（票數 = 相似度），拿掉已經買過的，取票數最高的 n 個
  const owned = new Set(bought);
  const scores = new Map<string, Item>();
  for (const code of bought) {
    for (const item of similarMap[code] ?? []) {
      if (owned.has(item.code)) continue;
      const prev = scores.get(item.code);
      const score = Math.round(((prev?.score ?? 0) + (item.score ?? 0)) * 1000) / 1000;
      // 推薦理由：優先用 similar_items.json 裡的 reason（推薦文案 Skill），沒有就寫是哪個商品投的票
      const reason = prev?.reason ?? item.reason ?? `因為他買過「${getProductName(code) ?? code}」`;
      scores.set(item.code, { ...item, score, reason });
    }
  }
  const ranked = [...scores.values()].sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
  return ranked.length > 0 ? ranked.slice(0, n) : popularFallback(bought, n);
}
