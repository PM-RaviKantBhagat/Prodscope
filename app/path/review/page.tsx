import type { Metadata } from "next";
import ReviewRunner from "@/components/ReviewRunner";

export const metadata: Metadata = { title: "Review | The PM path | Prodscope" };

export default function ReviewPage() {
  return (
    <article className="page narrow-lesson">
      <div className="eyebrow">Review</div>
      <h1>Cards you missed</h1>
      <ReviewRunner />
    </article>
  );
}
