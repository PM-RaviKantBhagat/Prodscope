import type { Metadata } from "next";
import ProductList from "@/components/ProductList";
import { treeList } from "@/lib/kpi/trees";
import { SECTION_ORDER } from "@/lib/sections";

export const metadata: Metadata = { title: "Why did the metric drop? | Prodscope" };

export default function RcaIndex() {
  const list = treeList();
  const sections = SECTION_ORDER.map((section) => ({ section, items: list.filter((t) => t.section === section) })).filter((s) => s.items.length > 0);
  return (
    <article className="page wide">
      <div className="eyebrow">Root-cause practice</div>
      <h1>&ldquo;Orders dropped 15%. Why?&rdquo;</h1>
      <p className="lede">
        One of the most common PM interview questions. Each case gives you a real product, a sudden drop and data to dig through. You solve it in 6 steps: check
        the data, then when and where, then split it with the KPI tree, then go one level deeper, then form a hypothesis, then fix it. Every case is different.
      </p>
      <div className="rc-how">
        {["Is it real?", "When & where?", "Which branch?", "Which number?", "Why?", "Fix & prevent"].map((s, i) => (
          <span key={s}><b>{i + 1}</b>{s}</span>
        ))}
      </div>
      <ProductList sections={sections} base="/rca" />
    </article>
  );
}
