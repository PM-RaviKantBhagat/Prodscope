"use client";

import type { Database } from "sql.js";
import { SQL_SETUP } from "@/lib/path/sqlData";

/**
 * The SQL practice database, running in the learner's browser (sql.js / SQLite compiled to WebAssembly).
 * Loaded only when a SQL card is shown. Nothing is sent to a server.
 */
let db: Database | null = null;
let loading: Promise<void> | null = null;

export function loadSqlDb(): Promise<void> {
  if (db) return Promise.resolve();
  loading ??= import("sql.js").then(async (m) => {
    const SQL = await m.default({ locateFile: (file: string) => `/${file}` });
    const d = new SQL.Database();
    d.run(SQL_SETUP);
    db = d;
  });
  return loading;
}

export const sqlReady = () => db !== null;

export type Cell = string | number | null;
export type SqlResult = { columns: string[]; rows: Cell[][] } | { error: string };

/** Runs one read-only query. Anything that would change the data is refused, so every card sees the same tables. */
export function runSql(query: string): SqlResult {
  if (!db) return { error: "The practice database is still loading." };
  const q = query.trim().replace(/;\s*$/, "");
  if (!q) return { error: "Write a query first." };
  if (!/^(select|with)\b/i.test(q)) return { error: "Only SELECT queries can be run here." };
  if (q.includes(";")) return { error: "Run one query at a time." };
  try {
    const res = db.exec(q);
    if (res.length === 0) return { columns: [], rows: [] };
    return { columns: res[0].columns, rows: res[0].values as Cell[][] };
  } catch (e) {
    return { error: e instanceof Error ? e.message : String(e) };
  }
}

const norm = (v: Cell) => (typeof v === "number" ? Math.round(v * 100) / 100 : v);

/** Same values in the same shape. Row order counts only when the expected query sorts its rows. Column names don't count. */
export function sameResult(got: SqlResult, want: SqlResult, ordered: boolean): boolean {
  if ("error" in got || "error" in want) return false;
  if (got.columns.length !== want.columns.length || got.rows.length !== want.rows.length) return false;
  const key = (r: Cell[]) => JSON.stringify(r.map(norm));
  const a = got.rows.map(key);
  const b = want.rows.map(key);
  if (!ordered) {
    a.sort();
    b.sort();
  }
  return a.every((x, i) => x === b[i]);
}
