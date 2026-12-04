import type { Metadata } from "next";
import { notFound } from "next/navigation";
import CaseRunner from "@/components/CaseRunner";
import { CASES, caseBySlug } from "@/lib/cases";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return CASES.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = caseBySlug((await params).slug);
  return { title: c ? `${c.title}: ${c.company} case | Prodscope` : "Case | Prodscope" };
}

export default async function CasePage({ params }: Props) {
  const c = caseBySlug((await params).slug);
  if (!c) notFound();
  return (
    <article className="page">
      <CaseRunner c={c} />
    </article>
  );
}
