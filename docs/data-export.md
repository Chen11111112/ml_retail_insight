# data/ 的檔案與 LLM 設定

網站讀的模型與資料都放在專案根目錄的 `data/`。

> 這份說明放在 `docs/`，而不是 `data/` 裡面。這樣把 `data.zip` 解壓縮、整個換掉 `data/` 時，說明才不會跟著被刪掉。

## data/ 要放什麼

| 檔案 | 來源 | 用在哪裡 | 哪些 AI 工具需要 |
| --- | --- | --- | --- |
| popular.json | 第四章 data.zip | `lib/recommend.ts`：熱門商品、冷啟動推薦 | recommend_products、find_similar_products |
| similar_items.json | 第四章 data.zip | `lib/recommend.ts`：買了這個的人也買了 | recommend_products、find_similar_products |
| segments.json | 第四章 data.zip（第三章的 K-means） | `lib/inference.ts`：顧客分群 | get_customer_profile、get_segment_summary |
| churn_tree.json | 第四章 data.zip（第三章的決策樹） | `lib/inference.ts`：流失預測 | get_customer_profile、list_high_risk_customers |
| retail.db | 第五章 | `lib/db.ts`：即時算出顧客的 R、F、M、Tenure | get_customer_profile、list_high_risk_customers、recommend_products |

- 前四個檔案缺了，網站會出錯，一定要放。
- `retail.db` 可以晚點放。沒有它時，「問 AI」只能用 find_similar_products、get_segment_summary 兩個工具。另外三個工具會回傳「還沒有 data/retail.db」，AI 會照實告訴使用者。

所有 JSON 的 key 與型別都定義在 `lib/types.ts`。

## retail.db（第五章）

在 Colab 把整份 `clean` 存成 SQLite 資料庫，表名 `transactions`，跟講義第五章「匯出資料庫（SQLite）」相同：

```python
import sqlite3

con = sqlite3.connect("retail.db")
(clean
   .assign(InvoiceDate=clean["InvoiceDate"].astype(str),     # 日期存成文字：YYYY-MM-DD HH:MM:SS
           StockCode=clean["StockCode"].astype(str))
   .rename(columns={"Customer ID": "CustomerID"})             # 欄位名稱不要有空格
   [["Invoice", "StockCode", "Description", "Quantity", "InvoiceDate",
     "Price", "CustomerID", "Country", "TotalPrice"]]
   .to_sql("transactions", con, index=False, if_exists="replace"))
con.execute("CREATE INDEX IF NOT EXISTS idx_customer ON transactions(CustomerID)")
con.commit()
con.close()

from google.colab import files
files.download("retail.db")
```

下載後放進 `data/`。檔案有幾十 MB，`.gitignore` 已經排除它，不會推上 GitHub。

> 網站把「今天」固定為 2011-12-10，跟第三章的 `snapshot` 相同。

## LLM 連線設定（第六章）

把 `.env.example` 複製成 `.env.local`，填入三個值，再重新啟動 `npm run dev`：

| 變數 | 說明 |
| --- | --- |
| LLM_BASE_URL | OpenAI 相容 API 的網址，結尾是 `/v1` |
| LLM_API_KEY | 金鑰 |
| LLM_MODEL | 模型名稱。名稱要完全一樣（大小寫也算），可以用 `GET {LLM_BASE_URL}/models` 查 |

模型一定要支援 `tools` 參數（tool calling）。`.env`、`.env.local` 已經寫進 `.gitignore`，金鑰不會被推上 GitHub。
