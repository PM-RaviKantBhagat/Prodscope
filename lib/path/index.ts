import s01 from "./content/s01.json";
import s02 from "./content/s02.json";
import s03 from "./content/s03.json";
import s04 from "./content/s04.json";
import s05 from "./content/s05.json";
import s06 from "./content/s06.json";
import s07 from "./content/s07.json";
import s08 from "./content/s08.json";
import s09 from "./content/s09.json";
import s10 from "./content/s10.json";
import s11 from "./content/s11.json";
import s17 from "./content/s17.json";
import s18 from "./content/s18.json";
import s19 from "./content/s19.json";
import { STAGES } from "./curriculum";
import { SegmentContentSchema, type Lesson, type SegmentContent } from "./schema";

/** Written content, by segment number. Add a file in lib/path/content and list it here. */
const CONTENT: SegmentContent[] = [s01, s02, s03, s04, s05, s06, s07, s08, s09, s10, s11, s17, s18, s19].map((c) => SegmentContentSchema.parse(c));

import type { LessonRef, StageView } from "./shared";
export * from "./shared";

const unitId = (segment: number, unit: number) => `s${String(segment).padStart(2, "0")}-u${unit}`;

/** The whole path for the map: every planned unit, with the lessons written so far (no card text). */
export function pathView(): StageView[] {
  return STAGES.map((st) => ({
    n: st.n,
    title: st.title,
    goal: st.goal,
    segments: st.segments.map((sg) => {
      const written = CONTENT.find((c) => c.segment === sg.n);
      return {
        n: sg.n,
        icon: sg.icon,
        title: sg.title,
        goal: sg.goal,
        units: sg.units.map((title, i) => {
          const id = unitId(sg.n, i + 1);
          const lessons = written?.units.find((u) => u.id === id)?.lessons ?? [];
          return { id, title, lessons: lessons.map((l) => ({ id: l.id, title: l.title, segment: sg.n, unit: title, cards: l.cards.length })) };
        }),
      };
    }),
  }));
}

/** Every written lesson in path order. A lesson unlocks when the one before it is done. */
export function lessonOrder(): LessonRef[] {
  return pathView().flatMap((st) => st.segments.flatMap((sg) => sg.units.flatMap((u) => u.lessons)));
}

export function getLesson(id: string): { lesson: Lesson; ref: LessonRef; next: LessonRef | null; segmentTitle: string } | null {
  const order = lessonOrder();
  const i = order.findIndex((l) => l.id === id);
  if (i < 0) return null;
  const seg = CONTENT.find((c) => c.segment === order[i].segment)!;
  const lesson = seg.units.flatMap((u) => u.lessons).find((l) => l.id === id)!;
  const segmentTitle = STAGES.flatMap((s) => s.segments).find((s) => s.n === order[i].segment)?.title ?? "";
  return { lesson, ref: order[i], next: order[i + 1] ?? null, segmentTitle };
}
