/** Light, client-safe pieces of the path (no lesson content, no zod). */
export type LessonRef = { id: string; title: string; segment: number; unit: string; cards: number };
export type UnitView = { id: string; title: string; lessons: LessonRef[] };
export type SegmentView = { n: number; icon: string; title: string; goal: string; units: UnitView[] };
export type StageView = { n: number; title: string; goal: string; segments: SegmentView[] };

/** Progress key for a finished path lesson (kept in the shared learn state, so it syncs with the account). */
export const lessonKey = (id: string) => `lp:${id}`;
