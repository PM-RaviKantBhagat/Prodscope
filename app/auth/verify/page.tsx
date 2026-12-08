import type { Metadata } from "next";
import { Suspense } from "react";
import VerifyRunner from "@/components/VerifyRunner";

export const metadata: Metadata = { title: "Signing you in | Prodscope", robots: { index: false } };

export default function Verify() {
  return (
    <article className="page narrow af-page">
      <Suspense><VerifyRunner /></Suspense>
    </article>
  );
}
