import type { Metadata } from "next";
import Workout from "@/components/Workout";
import { cardsFor } from "@/lib/cards";
import { dayHash, dayKey, dayNumber } from "@/lib/daily";
import { IDEAS } from "@/lib/ideas";
import { getTree, treeList } from "@/lib/kpi/trees";
import { dailySlug } from "@/lib/kpi/progress";
import { getStore } from "@/lib/store";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Today's PM workout | Prodscope" };

export default async function TodayPage() {
  const day = dayKey();
  const slug = dailySlug(treeList().map((t) => t.slug), day);
  const tree = getTree(slug)!;
  const t = await getStore().get(slug).catch(() => null);
  const all = t ? cardsFor(t.company, t.report).filter((c) => c.kind !== "term" || c.back.length < 200) : [];
  const h = dayHash(day, "cards");
  const cards = [...all].sort((a, b) => ((dayHash(a.front, String(h)) % 1000) - (dayHash(b.front, String(h)) % 1000))).slice(0, 5);
  const iq = t?.report.interviewQuestions ?? [];
  const question = iq.length ? iq[dayNumber(day) % iq.length] : null;
  const idea = IDEAS[dayNumber(day) % IDEAS.length];
  return (
    <article className="page">
      <Workout day={day} slug={slug} company={tree.company} oneLiner={tree.oneLiner} cards={cards} question={question} idea={idea} />
    </article>
  );
}
