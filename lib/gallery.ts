import { getStore, type GalleryItem } from "./store";
import { COMMUNITY_SECTION, SECTION_ORDER, SEED, sectionSlug } from "./sections";

const seedRank = new Map(SEED.map((p) => [p.domain, p.rank]));

export type Group = { section: string; id: string; items: GalleryItem[] };

/** Every teardown, one per site, grouped into the gallery categories in list order. */
let cache: { at: number; items: GalleryItem[] } | null = null;
const CACHE_MS = 60_000;

/** The gallery list is read on every page by the layout, so keep it for a minute instead of querying each time. */
async function loadGallery(): Promise<GalleryItem[]> {
  if (cache && Date.now() - cache.at < CACHE_MS) return cache.items;
  try {
    const items = await getStore().listGallery();
    cache = { at: Date.now(), items };
    return items;
  } catch (e) {
    console.error("gallery load failed", e);
    return cache?.items ?? [];
  }
}

export async function getGroups(): Promise<Group[]> {
  const items = await loadGallery();
  const order = [...SECTION_ORDER, COMMUNITY_SECTION];
  return order
    .map((section) => ({
      section,
      id: sectionSlug(section),
      items: items
        .filter((t) => (order.includes(t.section) ? t.section : COMMUNITY_SECTION) === section)
        .sort((a, b) => (seedRank.get(a.domain) ?? 999) - (seedRank.get(b.domain) ?? 999) || b.createdAt.localeCompare(a.createdAt)),
    }))
    .filter((g) => g.items.length > 0);
}
