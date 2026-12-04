import type { Metadata } from "next";
import PathView from "@/components/PathView";

export const metadata: Metadata = { title: "Your 30-day PM path | Prodscope" };

export default function PathPage() {
  return (
    <article className="page">
      <PathView />
    </article>
  );
}
