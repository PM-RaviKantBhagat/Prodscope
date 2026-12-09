"use client";

import { useEffect, useState } from "react";
import { SQL_TABLES } from "@/lib/path/sqlData";
import { loadSqlDb, runSql, sqlReady, type SqlResult } from "./sqlEngine";

/** A SQL exercise: write a query, run it on the sample database, then check it. */
export default function SqlCard({ solution, query, setQuery, checked }: { solution: string; query: string; setQuery: (q: string) => void; checked: boolean }) {
  const [ready, setReady] = useState(sqlReady());
  const [failed, setFailed] = useState(false);
  const [out, setOut] = useState<SqlResult | null>(null);

  useEffect(() => {
    if (!ready) loadSqlDb().then(() => setReady(true), () => setFailed(true));
  }, [ready]);

  // After checking, show what the learner's query returns next to the expected result.
  useEffect(() => {
    if (checked && ready) setOut(runSql(query));
  }, [checked, ready, query]);

  if (failed) return <p className="lp-note">The practice database couldn&rsquo;t load. Check your connection and reload the page.</p>;

  return (
    <div className="lp-sql">
      <details className="lp-sql-tables">
        <summary>Tables: {SQL_TABLES.map((t) => t.name).join(", ")}</summary>
        {SQL_TABLES.map((t) => (
          <p key={t.name}><code>{t.name}</code>({t.columns.join(", ")})<br /><small>{t.note}</small></p>
        ))}
      </details>
      <label className="lp-sql-label" htmlFor="sql-editor">Your query</label>
      <textarea
        id="sql-editor"
        className="lp-sql-editor"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        disabled={!ready || checked}
        placeholder={ready ? "SELECT ..." : "Loading the practice database..."}
        rows={5}
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
      />
      {!checked && (
        <button className="btn ghost lp-sql-run" disabled={!ready || !query.trim()} onClick={() => setOut(runSql(query))}>
          ▶ Run query
        </button>
      )}
      {out && <ResultTable title={checked ? "Your result" : "Result"} r={out} />}
      {checked && ready && <ResultTable title="Expected result" r={runSql(solution)} />}
    </div>
  );
}

function ResultTable({ title, r }: { title: string; r: SqlResult }) {
  if ("error" in r) return <div className="lp-sql-out"><b>{title}</b><p className="lp-sql-err">⚠ {r.error}</p></div>;
  const shown = r.rows.slice(0, 8);
  return (
    <div className="lp-sql-out">
      <b>{title}</b>
      {r.columns.length === 0 ? (
        <p className="lp-note">No rows.</p>
      ) : (
        <div className="lp-sql-scroll">
          <table>
            <thead><tr>{r.columns.map((c, i) => <th key={i}>{c}</th>)}</tr></thead>
            <tbody>
              {shown.map((row, i) => <tr key={i}>{row.map((v, j) => <td key={j}>{v === null ? "NULL" : typeof v === "number" && !Number.isInteger(v) ? String(Number(v.toFixed(4))) : String(v)}</td>)}</tr>)}
            </tbody>
          </table>
          {r.rows.length > shown.length && <p className="lp-note">+ {r.rows.length - shown.length} more rows</p>}
        </div>
      )}
    </div>
  );
}
