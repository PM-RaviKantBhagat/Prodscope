import type { Metadata } from "next";
import CaseList from "@/components/CaseList";

export const metadata: Metadata = { title: "Cases | Prodscope", description: "PM cases solved one step at a time, with a coach checking every step." };

export default function CasesPage() {
  return (
    <article className="page">
      <h1 className="dr-title">Cases</h1>
      <p className="lede">Real PM problems, solved one step at a time. The coach checks each step before you move on, so you find out exactly where your thinking breaks, and fix it there.</p>
      <CaseList />
    </article>
  );
}
