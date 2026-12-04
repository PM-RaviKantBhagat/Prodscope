import type { Metadata } from "next";
import Interview from "@/components/Interview";
import { treeList } from "@/lib/kpi/trees";

export const metadata: Metadata = { title: "AI mock interview | Prodscope" };

export default async function InterviewPage({ searchParams }: { searchParams: Promise<{ company?: string; q?: string; mode?: string }> }) {
  const sp = await searchParams;
  const products = treeList()
    .map(({ slug, company }) => ({ slug, company }))
    .sort((a, b) => a.company.localeCompare(b.company));
  return (
    <article className="page">
      <Interview products={products} initialCompany={sp.company} initialQ={sp.q?.slice(0, 400)} initialMode={sp.mode} />
    </article>
  );
}
