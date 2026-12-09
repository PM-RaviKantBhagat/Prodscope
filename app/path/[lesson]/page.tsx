import type { Metadata } from "next";
import { notFound } from "next/navigation";
import LessonPlayer from "@/components/LessonPlayer";
import { getLesson, lessonOrder } from "@/lib/path";

type Props = { params: Promise<{ lesson: string }> };

export function generateStaticParams() {
  return lessonOrder().map((l) => ({ lesson: l.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const found = getLesson((await params).lesson);
  return { title: found ? `${found.lesson.title} | The PM path | Prodscope` : "The PM path | Prodscope" };
}

export default async function LessonPage({ params }: Props) {
  const found = getLesson((await params).lesson);
  if (!found) notFound();
  const { lesson, ref, next, segmentTitle } = found;
  return (
    <article className="page narrow-lesson">
      <LessonPlayer key={lesson.id} lesson={lesson} segmentTitle={segmentTitle} unitTitle={ref.unit} next={next && { id: next.id, title: next.title }} />
    </article>
  );
}
