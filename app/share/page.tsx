import type { Metadata } from "next";
import Link from "next/link";
import { readShare, shareQuery, shareText } from "@/lib/share";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const p = readShare(await searchParams);
  const t = shareText(p);
  const img = `/share/og?${shareQuery(p)}`;
  return { title: `${t.title} | Prodscope`, description: t.sub, openGraph: { title: t.title, description: t.sub, images: [{ url: img, width: 1200, height: 630 }] }, twitter: { card: "summary_large_image", images: [img] } };
}

export default async function SharePage({ searchParams }: Props) {
  const p = readShare(await searchParams);
  const t = shareText(p);
  return (
    <article className="page narrow share-page">
      <img src={`/share/og?${shareQuery(p)}`} alt={t.title} className="share-img" width={1200} height={630} />
      <h1>{t.title}</h1>
      <p className="lede">{t.sub} Prodscope is free practice for anyone moving into product management, from any background.</p>
      <div className="hub-go">
        <Link className="btn" href={t.href}>{t.cta} →</Link>
        <Link className="btn ghost" href="/path">See the 30-day path</Link>
      </div>
    </article>
  );
}
