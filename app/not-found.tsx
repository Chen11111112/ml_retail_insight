// 找不到網頁時顯示的畫面
import Link from "next/link";

export default function NotFound() {
  return (
    <section className="card empty">
      <p className="eyebrow" style={{ marginBottom: 0 }}>404</p>
      <h1 style={{ fontSize: 28 }}>找不到這個頁面</h1>
      <p className="muted">網址可能打錯了，或是這個頁面已經不存在。</p>
      <Link href="/" className="button">回到問 AI</Link>
    </section>
  );
}
