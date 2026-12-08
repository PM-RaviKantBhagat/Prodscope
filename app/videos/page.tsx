import type { Metadata } from "next";
import Link from "next/link";
import VideoEmbed from "@/components/VideoEmbed";
import { CHANNEL_URL, allVideos } from "@/lib/videos";

export const metadata: Metadata = {
  title: "Video teardowns | Prodscope",
  description: "Watch full product teardowns explained in simple words. A new video every Sunday.",
};

const fmt = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export default function VideosPage() {
  const videos = allVideos();
  return (
    <article>
      <header className="report-head">
        <div className="eyebrow">Video teardowns</div>
        <h1>Watch a product, torn down.</h1>
        <p className="tagline">A full teardown in simple words, a new one every Sunday. Read the written teardown next to it for every detail.</p>
        <div className="hub-go">
          <a className="btn" href={CHANNEL_URL} target="_blank" rel="noreferrer">Subscribe on YouTube</a>
          <Link className="btn ghost" href="/library">All 200 written teardowns</Link>
        </div>
      </header>
      <div className="video-grid">
        {videos.map((v) => (
          <div key={v.youtubeId} className="video-card">
            <VideoEmbed id={v.youtubeId} title={v.title} />
            <h3>{v.title}</h3>
            <span className="hint">{fmt(v.date)} · {v.length} · <Link href={`/t/${v.slug}`}>Read the {v.company} teardown</Link></span>
          </div>
        ))}
      </div>
    </article>
  );
}
