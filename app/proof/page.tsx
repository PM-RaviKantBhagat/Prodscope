import type { Metadata } from "next";
import ProofBuilder from "@/components/ProofBuilder";

export const metadata: Metadata = { title: "Your proof page | Prodscope" };

export default function ProofPage() {
  return (
    <article className="page">
      <h1 className="dr-title">Your proof page</h1>
      <ProofBuilder />
    </article>
  );
}
