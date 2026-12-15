// 第五章：從資料庫撈出顧客的交易紀錄，算出特徵
// 資料來源：Colab 匯出的 data/retail.db（SQLite，表名 transactions，匯出方式見 docs/data-export.md）
// 這個檔案只能在伺服器端使用（better-sqlite3 是 Node.js 原生套件）
import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import type { Features } from "@/lib/types";

const DB_PATH = path.join(process.cwd(), "data", "retail.db");
let db: Database.Database | null = null;

// 第一次用到時才打開資料庫；還沒放 retail.db 時回傳 null，頁面會顯示提示
function getDb(): Database.Database | null {
  if (!db && fs.existsSync(DB_PATH)) db = new Database(DB_PATH, { readonly: true });
  return db;
}

export function hasDatabase(): boolean {
  return getDb() !== null;
}

// 資料只到 2011/12/09，所以「今天」固定為資料最後一天的隔天
// 跟第三章 Colab 裡的 snapshot 相同
export const SNAPSHOT = "2011-12-10";

const DAY = 24 * 60 * 60 * 1000;
const daysBetween = (from: string, to: string) =>
  Math.floor((Date.parse(to) - Date.parse(from.slice(0, 10))) / DAY);

export function getCustomerFeatures(customerId: string): Features | null {
  const db = getDb();
  if (!db) return null;

  // TODO(第五章)：用 SQL 算出這位顧客的 R、F、M 與第一次購買日
  // 提示：最後一次購買 MAX(InvoiceDate) AS last、第一次購買 MIN(InvoiceDate) AS first、
  //       不重複發票數 COUNT(DISTINCT Invoice) AS frequency、總金額 SUM(TotalPrice) AS monetary
  //       顧客編號一定要用 ? 傳入，不能用字串拼接
  const row = db
  .prepare(
    `SELECT MAX(InvoiceDate)          AS last,
            MIN(InvoiceDate)          AS first,
            COUNT(DISTINCT Invoice)   AS frequency,
            SUM(TotalPrice)           AS monetary
       FROM transactions
      WHERE CustomerID = ?`
  )
    .get(customerId) as { last: string | null; first: string; frequency: number; monetary: number };

  if (!row.last) return null; // 查無此顧客

  return {
    Recency: daysBetween(row.last, SNAPSHOT),
    Frequency: row.frequency,
    Monetary: row.monetary,
    Tenure: daysBetween(row.first, SNAPSHOT),
  };
}

export function getCustomerItems(customerId: string): string[] {
  const db = getDb();
  if (!db) return [];
  const rows = db
    .prepare(`SELECT DISTINCT StockCode FROM transactions WHERE CustomerID = ?`)
    .all(customerId) as { StockCode: string }[];
  return rows.map((r) => r.StockCode);
}

// 一次算出所有顧客的特徵（顧客清單頁用），SQL 跟 getCustomerFeatures 一樣，只是改成 GROUP BY
export type CustomerFeatures = { customerId: string; features: Features };

export function getAllCustomerFeatures(): CustomerFeatures[] {
  const db = getDb();
  if (!db) return [];
  const rows = db
    .prepare(
      `SELECT CustomerID                AS customerId,
              MAX(InvoiceDate)          AS last,
              MIN(InvoiceDate)          AS first,
              COUNT(DISTINCT Invoice)   AS frequency,
              SUM(TotalPrice)           AS monetary
         FROM transactions
        WHERE CustomerID IS NOT NULL
        GROUP BY CustomerID`
    )
    .all() as { customerId: string; last: string; first: string; frequency: number; monetary: number }[];

  return rows.map((row) => ({
    customerId: String(row.customerId),
    features: {
      Recency: daysBetween(row.last, SNAPSHOT),
      Frequency: row.frequency,
      Monetary: row.monetary,
      Tenure: daysBetween(row.first, SNAPSHOT),
    },
  }));
}

// 資料庫裡有沒有這位顧客
export function customerExists(customerId: string): boolean {
  const db = getDb();
  if (!db) return false;
  const row = db.prepare(`SELECT 1 FROM transactions WHERE CustomerID = ? LIMIT 1`).get(customerId);
  return row !== undefined;
}

// 這位顧客最近的幾張訂單（顧客檔案頁用）
export type RecentOrder = { invoice: string; date: string; items: number; total: number };

export function getRecentOrders(customerId: string, limit = 5): RecentOrder[] {
  const db = getDb();
  if (!db) return [];
  return db
    .prepare(
      `SELECT Invoice                 AS invoice,
              MIN(InvoiceDate)        AS date,
              COUNT(*)                AS items,
              ROUND(SUM(TotalPrice), 2) AS total
         FROM transactions
        WHERE CustomerID = ?
        GROUP BY Invoice
        ORDER BY date DESC
        LIMIT ?`
    )
    .all(customerId, limit) as RecentOrder[];
}

// 總覽頁的 KPI：總營收、顧客數、訂單數
export type OverviewStats = { revenue: number; customers: number; orders: number };

export function getOverviewStats(): OverviewStats | null {
  const db = getDb();
  if (!db) return null;

  // TODO(第五章)：用一句 SQL 算出總營收（SUM）、不重複的顧客數與訂單數（COUNT DISTINCT）
  // 提示：欄位名稱要取成 revenue、customers、orders，跟 OverviewStats 一樣
  return db
  .prepare(
    `SELECT SUM(TotalPrice)            AS revenue,
            COUNT(DISTINCT CustomerID) AS customers,
            COUNT(DISTINCT Invoice)    AS orders
       FROM transactions`
  )
    .get() as OverviewStats;
}