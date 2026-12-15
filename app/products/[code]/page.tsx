// app/products/[code]/page.tsx
// 講義第四章「接上 Next.js」：在商品頁面顯示「買了這個的人也買了」
import type { Metadata } from "next";
import Link from "next/link";
import { getSimilar } from "@/lib/recommend";
import { getProductName, hasSimilarItems } from "@/lib/products";
import type { Item } from "@/lib/types";

type Props = { params: Promise<{ code: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { code } = await params;
  return { title: getProductName(code) ?? `商品 ${code}` };
}

export default async function ProductPage({ params }: Props) {
  const { code } = await params;
  const items: Item[] = getSimilar(code);   // TODO：取得推薦清單
  const coldStart = !hasSimilarItems(code); // 相似商品表裡沒有這個商品

  return (
    <>
      <header className="page-header">
        <div>
          <Link href="/" className="back-link">← 問 AI</Link>
          <p className="eyebrow">HyC · 商品</p>
          <h1 className="title-sm">{getProductName(code) ?? `商品 ${code}`}</h1>
          <p>商品編號 {code}</p>
        </div>
      </header>

      <section className="card">
        <div className="card-header">
          <h2>買了這個的人也買了</h2>
          <p>{coldStart ? "熱門推薦" : "協同過濾：共同購買的餘弦相似度"}</p>
        </div>
        {coldStart && (
          <p className="callout info" style={{ marginBottom: 12 }}>
            冷啟動：這個商品還沒有相似商品資料（可能是新商品，或買過的顧客少於 20 位），先顯示熱門商品。
          </p>
        )}
        <ol className="item-list">
          {items.map((item, i) => (
            <li key={item.code}>
              <span className="item-rank">{i + 1}</span>
              <span className="item-main">
                <Link href={`/products/${item.code}`}>{item.name.trim()}</Link>
                {item.reason && <small>{item.reason}</small>}
              </span>
              {item.score !== undefined && <span className="small muted">相似度 {item.score}</span>}
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
