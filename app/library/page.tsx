import type { Metadata } from "next";
import ProductList from "@/components/ProductList";
import TeardownForm from "@/components/TeardownForm";
import { FREE_PER_PERSON_PER_DAY } from "@/lib/limits";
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
        Reference material for your practice: users, problems, business model, north star, KPI tree and interview questions for each product. Tip: try
        the thinking yourself first, then read the teardown to compare.
      </p>
      <ProductList sections={sections} base="/t" random={false} />
      <section id="request" className="lib-request">
        <h2>Need a product that isn&rsquo;t here?</h2>
        <p className="hint">Generate a teardown of any company from its website. It&rsquo;s AI-written, so check it against the sources.</p>
        <TeardownForm freePerDay={FREE_PER_PERSON_PER_DAY} />
      </section>
    </article>
  );
}
