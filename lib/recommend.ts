// lib/recommend.ts
import popular from "@/data/popular.json";
import similar from "@/data/similar_items.json";

export type Item = { code: string; name: string; score?: number };

export function getPopular(n = 10): Item[] {
  return (popular as Item[]).slice(0, n);
}

export function getSimilar(code: string): Item[] {
  // TODO：查不到這個商品時（冷啟動），退回熱門推薦
  return (similar as Record<string, Item[]>)[code] ?? getPopular(5);
}