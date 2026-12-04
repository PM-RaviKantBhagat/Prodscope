import type { Metadata } from "next";
import { notFound } from "next/navigation";
import DrillRunner from "@/components/DrillRunner";
import { MOVES, moveById } from "@/lib/moves";
import { getNavGroups } from "@/lib/navGroups";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ move: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const m = moveById((await params).move);
  return { title: m ? `${m.name} drill | Prodscope` : "Drill | Prodscope" };
}

export default async function DrillPage({ params }: Props) {
  const m = moveById((await params).move);
  if (!m) notFound();
  const groups = await getNavGroups().catch(() => []);
  const seen = new Set<string>();
  const products = groups.flatMap((g) => g.items).filter((p) => (seen.has(p.slug) ? false : (seen.add(p.slug), true))).map((p) => ({ slug: p.slug, company: p.company }));
  if (!products.length) products.push({ slug: "swiggy-instamart", company: "Swiggy" });
  return (
    <article className="page">
      <DrillRunner move={m} products={products} />
    </article>
  );
}

export function generateStaticParams() {
  return MOVES.map((m) => ({ move: m.id }));
}
