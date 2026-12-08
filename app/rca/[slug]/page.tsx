import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import RcaGame from "@/components/RcaGame";
import { getTree, randomTreeSlug, treeList } from "@/lib/kpi/trees";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const t = getTree((await params).slug);
  return { title: t ? `Why did ${t.company}'s numbers drop? | Prodscope` : "Root-cause practice | Prodscope" };
}

export default async function RcaPlay({ params }: Props) {
  const { slug } = await params;
  if (slug === "random") redirect(`/rca/${randomTreeSlug()}`);
  const tree = getTree(slug);
  if (!tree) notFound();
  return (
    <article className="page kpi-page">
      <RcaGame key={tree.slug} tree={tree} next={randomTreeSlug(tree.slug)} slugs={treeList().map((t) => t.slug)} />
    </article>
  );
}
