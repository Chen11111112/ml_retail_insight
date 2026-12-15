// 商品資訊：從第四章匯出的 popular.json、similar_items.json 找商品名稱
// （lib/recommend.ts 是講義第四章的檔案，這裡放講義以外、網站畫面需要的小工具）
import popular from "@/data/popular.json";
import similar from "@/data/similar_items.json";
import type { Item, SimilarItems } from "@/lib/types";

const popularList = popular as Item[];
const similarMap = similar as SimilarItems;

// 商品名稱；原始資料的名稱常常有多餘的空白，順便去掉
export function getProductName(code: string): string | undefined {
  const found =
    popularList.find((p) => p.code === code) ??
    Object.values(similarMap).flat().find((p) => p.code === code);
  return found?.name.trim();
}

// 這個商品有沒有相似商品資料（沒有的話就是冷啟動）
export function hasSimilarItems(code: string): boolean {
  return code in similarMap;
}
