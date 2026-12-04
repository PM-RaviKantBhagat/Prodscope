import type { Metadata } from "next";
import KpiHub from "@/components/KpiHub";
import { treeList } from "@/lib/kpi/trees";
import { SECTION_ORDER } from "@/lib/sections";

export const metadata: Metadata = { title: "Learn to build KPI trees | Prodscope" };

export default function KpiIndex() {
  const list = treeList();
  const sections = SECTION_ORDER.map((section) => ({ section, items: list.filter((t) => t.section === section) })).filter((s) => s.items.length > 0);
  return (
    <article className="page wide">
      <div className="eyebrow">Learn to build KPI trees</div>
      <h1>Build any product&rsquo;s KPI tree in 5 minutes.</h1>
      <p className="lede">
        One question at a time: &ldquo;which number moves this one?&rdquo; Pick from three cards, learn why from every wrong pick,
        earn points and stars, and watch the tree grow. No lives, no limits. At the end, see the whole tree in 3D.
      </p>
      <KpiHub sections={sections} slugs={list.map((t) => t.slug)} names={Object.fromEntries(list.map((t) => [t.slug, t.company]))} />
    </article>
  );
}
