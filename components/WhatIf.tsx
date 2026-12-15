// components/WhatIf.tsx
"use client";
// 第五章：假設情境 —— 拖動滑桿改變顧客特徵，在瀏覽器裡即時重算流失風險與決策路徑
// 能在瀏覽器執行，是因為 lib/inference.ts 只讀 JSON，沒有用到資料庫
import { useState } from "react";
import { predictChurn, type Features } from "@/lib/inference";
import { FEATURE_LABELS, formatFeature, formatPercent } from "@/lib/format";
import { DecisionPath, RiskMeter } from "@/components/Risk";
import type { FeatureName } from "@/lib/types";

// 每個滑桿的範圍；如果顧客本身的數值更大，就把上限放大
function sliderRanges(initial: Features): Record<FeatureName, { max: number; step: number }> {
  return {
    Recency: { max: Math.max(400, initial.Recency), step: 1 },
    Frequency: { max: Math.max(60, initial.Frequency), step: 1 },
    Monetary: { max: Math.max(20000, Math.ceil(initial.Monetary / 1000) * 1000), step: 10 },
    Tenure: { max: Math.max(750, initial.Tenure), step: 1 },
  };
}

const FEATURE_ORDER: FeatureName[] = ["Recency", "Frequency", "Monetary", "Tenure"];

export default function WhatIf({ initial }: { initial: Features }) {
  const [f, setF] = useState(initial);
  const ranges = sliderRanges(initial);

  const { prob, path } = predictChurn(f);   // 每次滑桿一動，就重新走一次樹
  const original = predictChurn(initial);
  const changed = FEATURE_ORDER.some((key) => f[key] !== initial[key]);

  return (
    <div className="whatif">
      <div>
        {FEATURE_ORDER.map((key) => (
          <div className="slider" key={key}>
            <label className="slider-top" htmlFor={`whatif-${key}`}>
              <span>{FEATURE_LABELS[key]}</span>
              <strong>{formatFeature(key, f[key])}</strong>
            </label>
            <input id={`whatif-${key}`} type="range" min={0} max={ranges[key].max} step={ranges[key].step}
              value={f[key]} onChange={(e) => setF({ ...f, [key]: Number(e.target.value) })} />
            <small>實際值：{formatFeature(key, initial[key])}</small>
          </div>
        ))}
        <button type="button" className="button button-ghost" onClick={() => setF(initial)} disabled={!changed}>
          還原成實際值
        </button>
      </div>

      <div className="stack">
        <div>
          <span className="stat-label">假設情境下的流失機率</span>
          <RiskMeter prob={prob} />
          <p className="small muted" style={{ marginTop: 6 }}>
            {changed
              ? `實際是 ${formatPercent(original.prob)}，調整後變成 ${formatPercent(prob)}`
              : "拖動左邊的滑桿，看看流失機率怎麼變"}
          </p>
        </div>
        <div>
          <span className="stat-label" style={{ marginBottom: 6 }}>決策路徑</span>
          <DecisionPath path={path} prob={prob} />
        </div>
      </div>
    </div>
  );
}
