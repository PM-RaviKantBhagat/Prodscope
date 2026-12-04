import type { Metadata } from "next";
import StartFlow from "@/components/StartFlow";

export const metadata: Metadata = { title: "Graduation check | Prodscope" };

export default function GraduatePage() {
  return (
    <article className="page">
      <StartFlow kind="final" />
    </article>
  );
}
