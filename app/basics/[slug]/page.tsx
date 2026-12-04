import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import BasicPage from "@/components/BasicPage";
import { BASICS, basicBySlug } from "@/lib/basics";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return BASICS.map((b) => ({ slug: b.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const b = basicBySlug((await params).slug);
  return { title: b ? `${b.title} | Prodscope basics` : "Basics | Prodscope", description: b?.oneLine };
}

export default async function Page({ params }: Props) {
  const b = basicBySlug((await params).slug);
  if (!b) notFound();
  return (
    <article className="page">
      <Link href="/basics" className="kg-back">← All basics</Link>
      <BasicPage slug={b.slug} />
    </article>
  );
}
