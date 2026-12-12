import { z } from "zod";

/** Every answer explains itself: the learner sees this right after checking. */
const why = z.string().min(15);

/**
 * The exercise types ("atoms") a path lesson is built from.
 * pick: graded options (best / okay / weak), each with its own why.
 * order: steps given in the CORRECT order; the player shuffles them.
 * sort: drop each item into one of 2-4 buckets.
 * spot: tap the one weak line.
 * tree: choose every true driver of a metric.
 * estimate: pick one assumption per step; the product must land in a realistic range.
 * plan: pick requests that fit team capacity; graded against the best achievable impact.
 * threshold: slide a model threshold to the right trade-off for the scenario.
 * sql: write a query against the sample database; graded by comparing results with the solution.
 */
export const CardSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("pick"),
    prompt: z.string(),
    options: z.array(z.object({ text: z.string(), grade: z.enum(["best", "okay", "weak"]), why })).min(2).max(4),
  }),
  z.object({ type: z.literal("order"), prompt: z.string(), steps: z.array(z.string()).min(3).max(5), why }),
  z.object({
    type: z.literal("sort"),
    prompt: z.string(),
    buckets: z.array(z.string()).min(2).max(4),
    items: z.array(z.object({ text: z.string(), bucket: z.number().int().min(0).max(3) })).min(3).max(6),
    why,
  }),
  z.object({ type: z.literal("spot"), prompt: z.string(), lines: z.array(z.string()).min(3).max(5), wrong: z.number().int().min(0).max(4), why }),
  z.object({
    type: z.literal("sql"),
    prompt: z.string(),
    /** A correct query. The learner's result must match its result (row order counts only if it has ORDER BY). */
    solution: z.string().regex(/^\s*(select|with)\b/i),
    starter: z.string().optional(),
    why,
  }),
  z.object({
    type: z.literal("estimate"),
    prompt: z.string(),
    /** What the final number counts, e.g. "orders a day". */
    unit: z.string(),
    /** Each step is one assumption; the estimate is the product of the chosen values. */
    steps: z
      .array(z.object({ label: z.string(), options: z.array(z.object({ text: z.string(), value: z.number().positive(), grade: z.enum(["best", "okay", "weak"]), why })).min(2).max(4) }))
      .min(2)
      .max(5),
    /** A realistic range for the answer. Inside it is right; within 3x of it is close. */
    range: z.tuple([z.number().positive(), z.number().positive()]),
    why,
  }),
  z.object({
    type: z.literal("plan"),
    prompt: z.string(),
    /** Team capacity in effort points. */
    capacity: z.number().int().positive(),
    items: z.array(z.object({ text: z.string(), effort: z.number().int().positive(), impact: z.number().int().positive(), note: z.string().optional() })).min(4).max(10),
    why,
  }),
  z.object({
    type: z.literal("threshold"),
    prompt: z.string(),
    /** Names of the two numbers that trade off as the threshold moves, e.g. "Fraud caught" and "Good customers blocked". */
    good: z.string(),
    bad: z.string(),
    /** Settings from least to most strict: the threshold label and both numbers as percentages. */
    points: z.array(z.object({ label: z.string(), good: z.number().min(0).max(100), bad: z.number().min(0).max(100) })).min(4).max(9),
    /** Index range of acceptable settings for this scenario (inclusive). */
    accept: z.tuple([z.number().int().min(0), z.number().int().min(0)]),
    why,
  }),
  z.object({ type: z.literal("tree"), prompt: z.string(), root: z.string(), options: z.array(z.string()).min(4).max(6), correct: z.array(z.number().int().min(0).max(5)).min(2).max(4), why }),
]);

export const LessonSchema = z.object({
  id: z.string().regex(/^s\d{2}-u\d-l\d$/),
  title: z.string(),
  /** 1-3 short teaching cards shown before the exercises. */
  teach: z.array(z.string()).min(1).max(3),
  cards: z.array(CardSchema).min(6).max(10),
  /** Optional link to a practice tool on the site, shown when the lesson is finished. */
  practice: z.object({ href: z.string().regex(/^\/[a-z0-9/-]*$/), label: z.string() }).optional(),
});

export const UnitContentSchema = z.object({ id: z.string().regex(/^s\d{2}-u\d$/), lessons: z.array(LessonSchema).min(1).max(6) });
export const SegmentContentSchema = z.object({ segment: z.number().int().min(1).max(23), units: z.array(UnitContentSchema).min(1) });

export type Card = z.infer<typeof CardSchema>;
export type Lesson = z.infer<typeof LessonSchema>;
export type SegmentContent = z.infer<typeof SegmentContentSchema>;
