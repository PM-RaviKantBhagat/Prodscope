import type { Metadata } from "next";
import { Suspense } from "react";
import AuthDone from "@/components/AuthDone";

export const metadata: Metadata = { title: "Signed in | Prodscope", robots: { index: false } };

export default function Done() {
  return (
    <article className="page narrow af-page">
      <Suspense><AuthDone /></Suspense>
    </article>
  );
}
