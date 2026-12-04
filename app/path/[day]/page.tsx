import type { Metadata } from "next";
import { notFound } from "next/navigation";
import DayRunner from "@/components/DayRunner";
import { DAYS, dayByNumber } from "@/lib/curriculum";

type Props = { params: Promise<{ day: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const d = dayByNumber(Number((await params).day));
  return { title: d ? `Day ${d.day}: ${d.title} | Prodscope` : "Your path | Prodscope" };
}

export default async function DayPage({ params }: Props) {
  const d = dayByNumber(Number((await params).day));
  if (!d) notFound();
  return (
    <article className="page">
      <DayRunner day={d} total={DAYS.length} />
    </article>
  );
}
