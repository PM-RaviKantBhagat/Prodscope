import type { Metadata } from "next";
import StartFlow from "@/components/StartFlow";

export const metadata: Metadata = { title: "Start | Prodscope" };

export default function StartPage() {
  return (
    <article className="page">
      <StartFlow kind="baseline" />
    </article>
  );
}
