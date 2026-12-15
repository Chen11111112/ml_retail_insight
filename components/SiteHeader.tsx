// 頂端導覽列：左邊是網站名稱，右邊是講義連結、Tool Calling 清單與「開始提問」
import Link from "next/link";
import ToolsPopover from "@/components/ToolsPopover";
import { NEEDS_DATABASE, tools } from "@/lib/tools";
import { hasDatabase } from "@/lib/db";

const HANDOUT_URL = "https://hyc.eshachem.com/program/%e3%80%90dt%e5%88%b0recsys%e3%80%91/";

export default function SiteHeader() {
  const database = hasDatabase(); // 有沒有第五章的 data/retail.db
  // 只把名稱、說明與能不能用交給瀏覽器端的按鈕
  const toolList = tools.map(({ function: fn }) => ({
    name: fn.name,
    description: fn.description,
    locked: NEEDS_DATABASE.includes(fn.name) && !database,
  }));

  return (
    <header className="site-header">
      <Link href="/" className="brand">
        <span className="brand-eyebrow">HyC</span>
        <span className="brand-name">顧客洞察 AI</span>
      </Link>
      <nav className="site-nav" aria-label="主要導覽">
        <a href={HANDOUT_URL} className="nav-link" target="_blank" rel="noreferrer">課程講義</a>
        <ToolsPopover tools={toolList} database={database} />
        <Link href="/" className="button">開始提問</Link>
      </nav>
    </header>
  );
}
