import type { Metadata } from "next";
import ProductList from "@/components/ProductList";
import { treeList } from "@/lib/kpi/trees";
import { SECTION_ORDER } from "@/lib/sections";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Library: 200 product teardowns | Prodscope" };

export default function LibraryPage() {
  const list = treeList();
  const sections = SECTION_ORDER.map((section) => ({ section, items: list.filter((t) => t.section === section) })).filter((s) => s.items.length > 0);
  return (
    <article className="page wide">
      <div className="eyebrow">Library</div>
      <h1>200 product teardowns.</h1>
      <p className="lede">
        Reference material for your practice: users, problems, business model, north star, KPI tree and interview questions for each product. Every teardown also feeds the drills: practise any thinking move on any of these products.
      </p>
      <ProductList sections={sections} base="/t" random={false} />
    </article>
  );
}
