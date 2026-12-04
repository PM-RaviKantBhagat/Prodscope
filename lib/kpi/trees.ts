import data from "./trees.json";

export type Decoy = { text: string; type: string; why: string; hint: string };
export type Leaf = { text: string; why: string };
export type Driver = { text: string; why: string; children: Leaf[] };
export type KpiTree = {
  slug: string;
  company: string;
  section: string;
  rank: number;
  oneLiner: string;
  nsm: { text: string; full: string; why: string };
  drivers: Driver[];
  guardrails: string[];
  brief: {
    what: string;
    problems: { pain: string; fix: string }[];
    money: string;
    streams: string[];
    users: string[];
    numbers: { label: string; value: string }[];
  };
  nsmDecoys: Decoy[];
  driverDecoys: Decoy[];
  leafDecoys: Decoy[];
  siblingHint: string;
};

const TREES = data as unknown as Record<string, KpiTree>;

export function getTree(slug: string): KpiTree | null {
  return TREES[slug] ?? null;
}

/** Light list for the hub: no tree text. */
export function treeList() {
  return Object.values(TREES)
    .sort((a, b) => a.rank - b.rank)
    .map((t) => ({ slug: t.slug, company: t.company, section: t.section }));
}

export function randomTreeSlug(not?: string) {
  const list = Object.keys(TREES).filter((s) => s !== not);
  return list[Math.floor(Math.random() * list.length)];
}
