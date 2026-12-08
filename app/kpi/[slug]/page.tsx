import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import KpiGame from "@/components/KpiGame";
import { getTree, randomTreeSlug, treeList } from "@/lib/kpi/trees";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const t = getTree((await params).slug);
  return { title: t ? `Build ${t.company}'s KPI tree | Prodscope` : "Learn to build KPI trees | Prodscope" };
}

export default async function KpiPlay({ params }: Props) {
  const { slug } = await params;
  if (slug === "random") redirect(`/kpi/${randomTreeSlug()}`);
  const tree = getTree(slug);
  if (!tree) notFound();
  return (
    <article className="page kpi-page">
      <KpiGame key={tree.slug} tree={tree} next={randomTreeSlug(tree.slug)} slugs={treeList().map((t) => t.slug)} />
    </article>
  );
}
