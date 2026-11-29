// Long video teardowns from the Prodscope YouTube channel.
// To add a new video: add one line at the top of VIDEOS. "slug" is the teardown page it belongs to (/t/<slug>).
export const CHANNEL_URL = "https://www.youtube.com/@ProdscopeHQ";

export type Video = {
  /** The id from the YouTube link, e.g. https://youtu.be/15mhgpAIpsQ -> "15mhgpAIpsQ". */
  youtubeId: string;
  /** Teardown page slug, e.g. "rapido" for /t/rapido. */
  slug: string;
  company: string;
  title: string;
  /** Publish date, YYYY-MM-DD. */
  date: string;
  /** Length shown on the card, e.g. "8 min". */
  length: string;
};

export const VIDEOS: Video[] = [
  { youtubeId: "15mhgpAIpsQ", slug: "rapido", company: "Rapido", title: "Rapido product teardown", date: "2026-11-29", length: "8 min" },
];

const newestFirst = [...VIDEOS].sort((a, b) => b.date.localeCompare(a.date));

export const allVideos = () => newestFirst;
export const videoFor = (slug: string) => newestFirst.find((v) => v.slug === slug);
