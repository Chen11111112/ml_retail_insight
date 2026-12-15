// 頂端導覽列：左邊是網站名稱，右邊是講義連結與「開始提問」
import Link from "next/link";

const HANDOUT_URL = "https://hyc.eshachem.com/program/%e3%80%90dt%e5%88%b0recsys%e3%80%91/";

export default function SiteHeader() {
  return (
    <header className="site-header">
      <Link href="/" className="brand">
        <span className="brand-eyebrow">HyC</span>
        <span className="brand-name">顧客洞察 AI</span>
      </Link>
      <nav className="site-nav" aria-label="主要導覽">
        <a href={HANDOUT_URL} className="nav-link" target="_blank" rel="noreferrer">課程講義</a>
        <Link href="/" className="button">開始提問</Link>
      </nav>
    </header>
  );
}
