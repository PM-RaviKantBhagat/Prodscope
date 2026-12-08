import type { Metadata } from "next";
import KpiHub from "@/components/KpiHub";
import { treeList } from "@/lib/kpi/trees";
import { SECTION_ORDER } from "@/lib/sections";

export const metadata: Metadata = { title: "Why did the metric drop? Root-cause game | Prodscope" };

export default function RcaIndex() {
  const list = treeList();
  const sections = SECTION_ORDER.map((section) => ({ section, items: list.filter((t) => t.section === section) })).filter((s) => s.items.length > 0);
  return (
    <article className="page wide">
      <div className="eyebrow">Root-cause game</div>
      <h1>&ldquo;Orders dropped 15%. Why?&rdquo;</h1>
      <p className="lede">
        The most common PM interview question, as a card game. A real product, a sudden drop and the data. Pick a card at each of 6 steps: is it real, when and
        where, which branch of the KPI tree, which number, why, and how to fix it. Wrong picks cost nothing and tell you why. Earn points and stars; every case is different.
      </p>
      <div className="rc-how">
        {["Is it real?", "When & where?", "Which branch?", "Which number?", "Why?", "Fix & prevent"].map((s, i) => (
          <span key={s}><b>{i + 1}</b>{s}</span>
        ))}
      </div>
      <KpiHub game="rca" sections={sections} slugs={list.map((t) => t.slug)} names={Object.fromEntries(list.map((t) => [t.slug, t.company]))} />
    </article>
  );
}
