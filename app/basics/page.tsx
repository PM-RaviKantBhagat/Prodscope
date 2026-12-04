import type { Metadata } from "next";
import Link from "next/link";
import { BASICS } from "@/lib/basics";
import { moveById } from "@/lib/moves";

export const metadata: Metadata = { title: "The basics | Prodscope", description: "The PM basics courses assume you already know, explained from your own job." };

export default function BasicsPage() {
  return (
    <article className="page">
      <h1 className="dr-title">The basics</h1>
      <p className="lede">The ideas PM courses and interviews assume you already know. Two minutes each, explained from the job you already do, with a quick self-check.</p>
      <div className="bl stagger">
        {BASICS.map((b) => (
          <Link key={b.slug} href={`/basics/${b.slug}`} className="bl-item">
            <span aria-hidden="true">{b.icon}</span>
            <span>
              <b>{b.title}</b>
              <small>{b.oneLine}</small>
              <em>Used in: {b.moves.map((m) => moveById(m)!.name).join(", ")}</em>
            </span>
          </Link>
        ))}
      </div>
    </article>
  );
}
