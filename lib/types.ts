// data/ 裡每個 JSON 檔的格式（key 與型別）
// Colab 匯出的檔案必須符合這些格式，網站才讀得懂

// ---------- 顧客特徵（第三章算的 RFM + Tenure）----------
export type Features = {
  Recency: number;   // 距離上次購買幾天
  Frequency: number; // 不重複的發票數
  Monetary: number;  // 總消費金額（英鎊）
  Tenure: number;    // 第一次購買到今天幾天
};

export type FeatureName = keyof Features;

// ---------- popular.json、similar_items.json（第四章）----------
// popular.json：Item[]，依「被多少位不同顧客買過」排序
// similar_items.json：{ "商品編號": Item[] }，每個商品最相似的 5 個商品
// （跟 lib/recommend.ts 的 Item 相同，多了選填的 reason）
export type Item = {
  code: string;    // 商品編號（StockCode）
  name: string;    // 商品名稱
  score?: number;  // 相似度（只有 similar_items.json 有）
  reason?: string; // 推薦理由（選填：第四章「推薦文案 Skill」產生後加進 similar_items.json）
};

export type SimilarItems = Record<string, Item[]>;

// ---------- segments.json（K-means 模型）----------
export type SegmentModel = {
  features: FeatureName[]; // 分群用了哪些特徵，順序要跟 mean、scale、centroids 對齊
  mean: number[];          // 標準化用的平均（取 log1p 之後）
  scale: number[];         // 標準化用的標準差
  centroids: number[][];   // 每一群的中心點（標準化之後的座標）
  names: string[];         // 每一群的名稱
};

// ---------- churn_tree.json（決策樹模型）----------
// 葉節點：流失機率；分支節點：問一個是非題「特徵 <= 門檻？」
export type TreeLeaf = { churn_prob: number };
export type TreeSplit = { feature: FeatureName; threshold: number; left: TreeNode; right: TreeNode };
export type TreeNode = TreeLeaf | TreeSplit;
