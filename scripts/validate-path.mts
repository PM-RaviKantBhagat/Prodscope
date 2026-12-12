// Checks every path content file: node --experimental-strip-types scripts/validate-path.mts
// Runs before every build, so a broken lesson never ships.
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import initSqlJs from "sql.js";
import { SegmentContentSchema } from "../lib/path/schema.ts";
import { SQL_SETUP } from "../lib/path/sqlData.ts";
import { bestPlan } from "../lib/path/plan.ts";

const SQL = await initSqlJs();
const db = new SQL.Database();
db.run(SQL_SETUP);

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "lib", "path", "content");
const problems: string[] = [];
const ids = new Set<string>();

for (const f of readdirSync(dir).filter((f) => f.endsWith(".json"))) {
  const raw = readFileSync(path.join(dir, f), "utf8");
  if (raw.includes("—")) problems.push(`${f}: contains an em dash`);
  const parsed = SegmentContentSchema.safeParse(JSON.parse(raw));
  if (!parsed.success) {
    problems.push(`${f}: ${parsed.error.message}`);
    continue;
  }
  const seg = `s${String(parsed.data.segment).padStart(2, "0")}`;
  for (const u of parsed.data.units) {
    if (!u.id.startsWith(seg)) problems.push(`${u.id} is not in ${seg}`);
    for (const l of u.lessons) {
      if (!l.id.startsWith(`${u.id}-`)) problems.push(`${l.id} is not in ${u.id}`);
      if (ids.has(l.id)) problems.push(`${l.id} is used twice`);
      ids.add(l.id);
      if (new Set(l.cards.map((c) => c.type)).size < 3) problems.push(`${l.id}: uses fewer than 3 card types`);
      l.cards.forEach((c, i) => {
        const at = `${l.id} card ${i + 1}`;
        if (c.type === "pick" && c.options.filter((o) => o.grade === "best").length !== 1) problems.push(`${at}: needs exactly one best option`);
        if (c.type === "spot" && c.wrong >= c.lines.length) problems.push(`${at}: wrong line out of range`);
        if (c.type === "sort" && c.items.some((x) => x.bucket >= c.buckets.length)) problems.push(`${at}: bucket out of range`);
        if (c.type === "sort" && new Set(c.items.map((x) => x.bucket)).size < 2) problems.push(`${at}: all items in one bucket`);
        if (c.type === "tree" && c.correct.some((x) => x >= c.options.length)) problems.push(`${at}: tree index out of range`);
        if (c.type === "estimate") {
          if (c.range[0] >= c.range[1]) problems.push(`${at}: range low must be below high`);
          if (c.steps.some((s) => s.options.filter((o) => o.grade === "best").length !== 1)) problems.push(`${at}: each step needs exactly one best option`);
          const best = c.steps.reduce((p, s) => p * s.options.find((o) => o.grade === "best")!.value, 1);
          if (best < c.range[0] || best > c.range[1]) problems.push(`${at}: best assumptions give ${best}, outside ${c.range[0]}-${c.range[1]}`);
        }
        if (c.type === "plan") {
          const total = c.items.reduce((s, it) => s + it.effort, 0);
          if (total <= c.capacity) problems.push(`${at}: everything fits, so there is no trade-off`);
          if (bestPlan(c.items, c.capacity).picks.length < 2) problems.push(`${at}: best plan should include at least 2 items`);
        }
        if (c.type === "estimate" && c.steps.every((st) => st.options[0].grade === "best")) problems.push(`${at}: best answer is first in every step (options aren't shuffled)`);
      if (c.type === "threshold") {
          if (c.accept[0] > c.accept[1] || c.accept[1] >= c.points.length) problems.push(`${at}: accept range out of bounds`);
          if (c.accept[1] - c.accept[0] >= c.points.length - 2) problems.push(`${at}: accept range too wide to be a decision`);
        }
        if (c.type === "sql") {
          try {
            const r = db.exec(c.solution);
            if (!r.length || !r[0].values.length) problems.push(`${at}: solution returns no rows`);
          } catch (e) {
            problems.push(`${at}: solution fails: ${e instanceof Error ? e.message : e}`);
          }
        }
      });
    }
  }
}

if (problems.length) {
  console.error(`Path content has ${problems.length} problem(s):\n- ${problems.join("\n- ")}`);
  process.exit(1);
}
console.log(`Path content OK: ${ids.size} lessons.`);
