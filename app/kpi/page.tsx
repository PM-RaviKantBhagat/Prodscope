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
      <h1>Build a product&rsquo;s KPI tree, card by card.</h1>
      <p className="lede">
        Pick a product. Find its north star, then the drivers under it, then the metrics under each driver. The decks are full of
        look-alikes on purpose. There are no lives: be wrong as often as you need, and every wrong card tells you why. At the
        end, you&rsquo;ll see the whole tree in 3D, built in the order you found it.
      </p>
      <KpiHub sections={sections} />
    </article>
  );
}
