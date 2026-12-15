// 第五章：自己做推論
// 資料來源：Colab 匯出的 data/segments.json、data/churn_tree.json
// 注意：這個檔案也會在瀏覽器執行（顧客檔案頁的「假設情境」），
// 所以不能 import 任何伺服器專用的模組（例如 better-sqlite3、node:fs）
import segments from "@/data/segments.json";
import churnTree from "@/data/churn_tree.json";
import type { Features, FeatureName, SegmentModel, TreeNode } from "@/lib/types";

export type { Features };

// 決策路徑上的一步：問了哪個特徵、門檻多少、實際值多少、往哪邊走
export type PathStep = {
  feature: FeatureName;
  threshold: number;
  value: number;
  direction: "left" | "right";
};

export type ChurnResult = { prob: number; path: PathStep[] };

// ---------- 顧客分群：K-means ----------
// 推論步驟必須跟 Colab 訓練時一模一樣：取 log1p → 標準化 → 找最近的中心點
export function assignSegment(f: Features): { id: number; name: string } {
  const s = segments as SegmentModel;

  // TODO(第五章)：1. 取 log1p  2. 減平均、除以標準差
  const x = s.features.map((key, i) => (Math.log1p(f[key]) - s.mean[i]) / s.scale[i]);

  // TODO(第五章)：3. 算出跟每個中心點的距離，取最近的
  let best = 0;
  let bestDist = Infinity;
  s.centroids.forEach((c, k) => {
    const d = c.reduce((sum, v, i) => sum + (x[i] - v) ** 2, 0);
    if (d < bestDist) {
      bestDist = d;
      best = k;
    }
  });

  return { id: best, name: s.names[best] ?? `群 ${best}` };
}

// ---------- 流失預測：決策樹 ----------
// 從樹根開始，一路回答是非題，直到走到葉節點；沿路記下每一題的答案
export function predictChurn(f: Features): ChurnResult {
  let node = churnTree as TreeNode;
  const path: PathStep[] = [];

  while (!("churn_prob" in node)) {
    const value = f[node.feature];
    // TODO(第五章)：小於等於門檻往 left，大於門檻往 right（跟 scikit-learn 規則相同）
    const direction = value <= node.threshold ? "left" : "right";

    // TODO(第五章)：把這一題記到 path（特徵、門檻、實際值、方向）
    path.push({ feature: node.feature, threshold: node.threshold, value, direction });

    node = direction === "left" ? node.left : node.right;
  }
  return { prob: node.churn_prob, path };
}

// ---------- 族群中心點換回原本的單位 ----------
// 中心點是「取 log1p、標準化之後」的座標，反過來做：乘標準差、加平均、再 expm1
// 得到的就是每一群「典型顧客」的 R、F、M
export function segmentCenters(): { id: number; name: string; center: Partial<Features> }[] {
  const s = segments as SegmentModel;
  return s.centroids.map((c, k) => {
    const center: Partial<Features> = {};
    s.features.forEach((key, i) => {
      center[key] = Math.expm1(c[i] * s.scale[i] + s.mean[i]);
    });
    return { id: k, name: s.names[k] ?? `群 ${k}`, center };
  });
}
