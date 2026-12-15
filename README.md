# 顧客洞察 AI

〖DT到RecSys〗寒假研習的專案範本。使用者用中文發問，LLM 判斷要執行哪個機器學習函式（分群、流失預測、推薦），再根據結果寫出回答。每個回答都會附上 AI 用了哪些工具、拿到了哪些數字。

## 啟動

```bash
npm install
```

1. 把第四章的 `data.zip` 解壓縮到 `data/`；有第五章的 `retail.db` 也一起放進去（見 [docs/data-export.md](docs/data-export.md)）。
2. 把 `.env.example` 複製成 `.env.local`，填入 LLM 的網址、金鑰與模型名稱。

```bash
npm run dev
```

打開 http://localhost:3000，會直接進入「問 AI」。

## 網站裡有什麼

| 頁面 | 章節 | 說明 |
| --- | --- | --- |
| `/ask` 問 AI | 第六章 | 主畫面。LLM 呼叫 `lib/tools.ts` 的工具，再把結果寫成回答 |
| `/customers/[id]` 顧客檔案 | 第五章 | 族群、流失風險、決策路徑、假設情境、推薦商品；AI 的結果會連到這裡 |
| `/products/[code]` 商品頁 | 第四章 | 買了這個的人也買了 |

## 程式在哪裡

| 檔案 | 做什麼 |
| --- | --- |
| `lib/agent.ts` | Agent 迴圈：問 LLM、執行工具、再問一次，最多 5 輪 |
| `lib/tools.ts` | 5 個工具的定義（名稱、說明、參數），以及每個工具實際呼叫哪個函式 |
| `app/actions.ts` | Server Action：`analyzeCustomer`（第五章）、`askAI`（第六章） |
| `lib/inference.ts` | K-means 分群、決策樹推論（瀏覽器也能執行，不能 import 資料庫） |
| `lib/recommend.ts`、`lib/customer-recommend.ts` | 協同過濾推薦 |
| `lib/db.ts` | 從 `data/retail.db` 用 SQL 算出顧客特徵 |

## 學生練習點

標記 `// TODO(第四章)`、`// TODO：`、`// TODO(第五章)`、`// TODO(第六章)` 的地方是上課要填的。搜尋 `TODO` 就能全部找到。

## 驗收

照講義第六章「測試：用問題清單驗收」的題目逐一詢問。每題都打開「AI 用了 N 個工具」，檢查兩件事：AI 有沒有選對工具，回答裡的數字跟工具結果是否一致。
