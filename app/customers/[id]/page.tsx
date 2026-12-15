// 第五章：顧客檔案 —— 族群、流失風險與決策路徑、假設情境、推薦商品
// 問 AI 的工具結果會連到這一頁
import type { Metadata } from "next";
import Link from "next/link";
import WhatIf from "@/components/WhatIf";
import { DecisionPath, RiskBadge, RiskMeter } from "@/components/Risk";
import { SearchIcon } from "@/components/Icons";
import { analyzeCustomer } from "@/app/actions";
import { getCustomerItems, getRecentOrders } from "@/lib/db";
import { isColdStart } from "@/lib/customer-recommend";
import { segmentCenters } from "@/lib/inference";
import { FEATURE_LABELS, formatFeature, formatMoney } from "@/lib/format";
import type { FeatureName } from "@/lib/types";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  return { title: `顧客 ${id}` };
}

const FEATURE_ORDER: FeatureName[] = ["Recency", "Frequency", "Monetary", "Tenure"];

export default async function CustomerPage({ params }: Props) {
  // Next.js 16：params 是 Promise，要先 await
  const { id } = await params;
  const profile = await analyzeCustomer(id);

  // 查無顧客，或還沒有 retail.db
  if (!profile.ok) {
    return (
      <section className="card empty">
        <span className="icon-circle"><SearchIcon size={22} /></span>
        <h1 style={{ fontSize: 20 }}>{profile.message}</h1>
        <p className="muted">請確認顧客編號，或回到「問 AI」換個問題試試看。</p>
        <Link href="/" className="button">回到問 AI</Link>
      </section>
    );
  }

  const center = segmentCenters()[profile.segment.id]?.center;
  const coldStart = isColdStart(getCustomerItems(id));
  const orders = getRecentOrders(id);

  return (
    <>
      <header className="page-header">
        <div>
          <Link href="/" className="back-link">← 問 AI</Link>
          <p className="eyebrow">HyC · 顧客檔案</p>
          <h1>顧客 {profile.customerId}</h1>
          <div className="row-between" style={{ justifyContent: "flex-start", marginTop: 14 }}>
            <span className="badge badge-primary">{profile.segment.name}</span>
            <RiskBadge prob={profile.churn.prob} />
          </div>
        </div>
      </header>

      {/* R、F、M、Tenure，並跟族群中心點（典型顧客）對照 */}
      <section className="grid grid-4" aria-label="顧客特徵">
        {FEATURE_ORDER.map((key) => (
          <div className="card" key={key}>
            <span className="stat-label">{FEATURE_LABELS[key]}</span>
            <span className="stat-value">{formatFeature(key, profile.features[key])}</span>
            <span className="stat-note">
              {center?.[key] !== undefined ? `族群中心點 ${formatFeature(key, center[key])}` : "分群沒有用到這個特徵"}
            </span>
          </div>
        ))}
      </section>

      <section className="card stack">
        <div className="card-header" style={{ marginBottom: 0 }}>
          <h2>流失風險</h2>
          <p>決策樹推論</p>
        </div>
        <RiskMeter prob={profile.churn.prob} />
        <div>
          <span className="stat-label" style={{ marginBottom: 6 }}>決策路徑（樹從上往下問的每一題）</span>
          <DecisionPath path={profile.churn.path} prob={profile.churn.prob} />
        </div>
      </section>

      <section className="card">
        <div className="card-header">
          <h2>假設情境</h2>
          <p>如果這位顧客的行為改變，流失風險會怎麼變？（在瀏覽器裡即時計算）</p>
        </div>
        <WhatIf initial={profile.features} />
      </section>

      <div className="grid grid-2">
        <section className="card">
          <div className="card-header">
            <h2>推薦商品</h2>
            <p>{coldStart ? "熱門推薦" : "協同過濾"}</p>
          </div>
          {coldStart && (
            <p className="callout info" style={{ marginBottom: 12 }}>
              冷啟動：這位顧客買過的商品都還沒有相似商品資料，先推薦熱門商品。
            </p>
          )}
          <ol className="item-list">
            {profile.recommendations.map((item, i) => (
              <li key={item.code}>
                <span className="item-rank">{i + 1}</span>
                <span className="item-main">
                  <Link href={`/products/${item.code}`}>{item.name.trim()}</Link>
                  {item.reason && <small>{item.reason}</small>}
                </span>
                {item.score !== undefined && <span className="small muted">分數 {item.score}</span>}
              </li>
            ))}
          </ol>
        </section>

        <section className="card">
          <div className="card-header">
            <h2>最近訂單</h2>
            <p>最多顯示 5 筆</p>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>發票號碼</th><th>日期</th><th className="num">品項</th><th className="num">金額</th></tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order.invoice}>
                    <td>{order.invoice}</td>
                    <td>{order.date.slice(0, 10)}</td>
                    <td className="num">{order.items}</td>
                    <td className="num">{formatMoney(order.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </>
  );
}
