import type { Metadata } from "next";
import { Figtree, Syne } from "next/font/google";
import SiteHeader from "@/components/SiteHeader";
import "./globals.css";

// 英文與數字字型：內文用 Figtree、標題用 Syne（建置時由 Next.js 下載並自行託管）
// 中文會自動退回系統字型（Mac 是蘋方、Windows 是微軟正黑體）
const body = Figtree({ subsets: ["latin"], variable: "--font-body", display: "swap" });
const display = Syne({ subsets: ["latin"], weight: ["600", "700", "800"], variable: "--font-display", display: "swap" });

export const metadata: Metadata = {
  title: { default: "顧客洞察 AI", template: "%s｜顧客洞察 AI" },
  description: "〖DT到RecSys〗寒假研習成果：用中文發問，由 LLM 呼叫分群、流失預測與推薦模型",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-Hant" className={`${body.variable} ${display.variable}`}>
      <body>
        <div className="shell-grid" aria-hidden="true" />
        <div className="app">
          <SiteHeader />
          <main className="content">
            <div className="content-inner">{children}</div>
          </main>
          <footer className="site-footer">@HyC · 〖DT到RecSys〗寒假研習 · 資料來源 UCI Online Retail II</footer>
        </div>
      </body>
    </html>
  );
}
