import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ProofView from "@/components/ProofView";
import { getProof } from "@/lib/proofStore";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getProof((await params).id);
  return { title: p ? `${p.name}: product thinking proof | Prodscope` : "Proof | Prodscope", description: p?.headline, robots: { index: false } };
}

export default async function PublicProof({ params }: Props) {
  const p = await getProof((await params).id);
  if (!p) notFound();
  return (
    <article className="page">
      <ProofView p={p} />
      <p className="pf-foot">Built on <Link href="/">Prodscope</Link>, the practice gym for product thinking. Content on this page was written and published by the person named above. <Link href={`/contact?type=report&page=/p/${(await params).id}`}>Report this page</Link></p>
    </article>
  );
}
