/** What a public proof page shows. Built in the browser from the learner's own progress; published only when they choose. */
export type ProofData = {
  name: string;
  headline: string;
  background: string;
  moves: { id: string; name: string; icon: string; level: number; levelName: string; reps: number; avg: number }[];
  cases: { title: string; company: string; score: number }[];
  answers: { case: string; prompt: string; move: string; answer: string; score: number }[];
  totals: { reps: number; cases: number; days: number; streak: number };
  updatedAt: string;
};
