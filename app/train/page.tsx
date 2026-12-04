import type { Metadata } from "next";
import TrainHub from "@/components/TrainHub";

export const metadata: Metadata = { title: "Train | Prodscope" };

export default function TrainPage() {
  return (
    <article className="page">
      <h1 className="dr-title">Your training</h1>
      <TrainHub />
    </article>
  );
}
