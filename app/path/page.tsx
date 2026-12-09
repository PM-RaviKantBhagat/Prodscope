import type { Metadata } from "next";
import PathMap from "@/components/PathMap";
import { pathView } from "@/lib/path";

export const metadata: Metadata = {
  title: "The PM path: basics to AI PM | Prodscope",
  description: "Five-minute lessons that take you from PM basics to interview-ready AI product manager, on real Indian products.",
};

export default function PathPage() {
  return (
    <article className="page">
      <div className="eyebrow">The PM path</div>
      <h1>From PM basics to AI PM, five minutes at a time.</h1>
      <p className="lede">
        One lesson a day on real products like Swiggy, Groww and Rapido. Every answer explains itself, mistakes come back for review,
        and each lesson unlocks the next.
      </p>
      <PathMap stages={pathView()} />
    </article>
  );
}
