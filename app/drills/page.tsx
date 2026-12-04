import type { Metadata } from "next";
import DrillHub from "@/components/DrillHub";

export const metadata: Metadata = { title: "Drills | Prodscope", description: "Train one PM thinking move at a time, on 200 real products." };

export default function DrillsPage() {
  return (
    <article className="page">
      <h1 className="dr-title">Drills</h1>
      <p className="lede">One thinking move at a time, on any of 200 real products. About 3 minutes a rep, endless reps. Level up each move from New to Sharp.</p>
      <DrillHub />
    </article>
  );
}
