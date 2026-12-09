"use client";

import Link from "next/link";
import AccountLink from "./AccountLink";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import StreakPill from "./StreakPill";

/** The practice tools: each one makes you produce an answer and get feedback. */
const PRACTICE: [string, string, string, string][] = [
  ["/path", "🛤️", "The PM path", "Five-minute lessons from basics to AI PM, one a day"],
  ["/cases", "🧩", "Cases", "Real PM problems, coached one step at a time"],
  ["/drills", "🎯", "Drills", "One thinking move at a time, on 200 real products"],
  ["/basics", "📘", "The basics", "What courses assume you know, explained from your job"],
  ["/kpi", "🌳", "KPI tree game", "Build any product's KPI tree, card by card"],
  ["/rca", "🚨", "Root-cause game", "\"Orders fell 15%. Why?\" Solve it card by card"],
  ["/build", "🚀", "Build a startup", "Run a startup from idea to profit; every call has a cost"],
];

export type NavGroup = { section: string; id: string; items: { slug: string; company: string; category: string }[] };

const norm = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, " ").trim();

export default function HeaderNav({ groups, playGroups }: { groups: NavGroup[]; playGroups: NavGroup[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const [menu, setMenu] = useState<null | "tear" | "play">(null);
  const [cat, setCat] = useState<string | null>(null);
  const menuGroups = menu === "play" ? playGroups : groups;
  // On wide screens show the first category straight away; on phones the list comes first.
  const cur = menuGroups.find((g) => g.id === cat) ?? null;
  const openMenu = (m: null | "tear" | "play") => {
    setMenu(m);
    setCat(m && typeof window !== "undefined" && window.innerWidth > 720 ? (m === "play" ? playGroups : groups)[0]?.id ?? null : null);
  };
  const close = () => setMenu(null);
  const setMenuOpen = (v: boolean) => !v && setMenu(null);
  const [q, setQ] = useState("");
  const [focused, setFocused] = useState(false);
  const [active, setActive] = useState(0);
  const menuRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);

  const all = useMemo(
    () => groups.flatMap((g) => g.items.map((t) => ({ ...t, section: g.section, key: norm(`${t.company} ${t.category}`), name: norm(t.company) }))),
    [groups],
  );

  const results = useMemo(() => {
    const n = norm(q);
    if (!n) return [];
    const starts = all.filter((t) => t.name.startsWith(n) || t.name.split(" ").some((w) => w.startsWith(n)));
    const rest = all.filter((t) => !starts.includes(t) && t.key.includes(n));
    return [...starts, ...rest].slice(0, 8);
  }, [all, q]);

  // Close menus when the page changes, on Escape, or on a click outside.
  useEffect(() => {
    setMenuOpen(false);
    setFocused(false);
    setQ("");
  }, [pathname]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && (setMenuOpen(false), setFocused(false));
    const onClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) setFocused(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, []);

  const go = (slug: string) => {
    setFocused(false);
    setQ("");
    router.push(`/t/${slug}`);
  };

  const showResults = focused && q.trim().length > 0;

  return (
    <div className="hnav">
      <div className="hsearch" ref={searchRef}>
        <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.5" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M13 13l4.5 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
        <input
          type="search"
          placeholder="Search a company, e.g. Swiggy"
          aria-label="Search a company teardown"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setActive(0);
            setFocused(true);
          }}
          onFocus={() => setFocused(true)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") (e.preventDefault(), setActive((a) => Math.min(a + 1, results.length - 1)));
            if (e.key === "ArrowUp") (e.preventDefault(), setActive((a) => Math.max(a - 1, 0)));
            if (e.key === "Enter" && results[active]) (e.preventDefault(), go(results[active].slug));
          }}
        />
        {showResults && (
          <div className="hsearch-results" role="listbox">
            {results.length === 0 ? (
              <div className="hs-empty">
                No teardown for &ldquo;{q.trim()}&rdquo; yet. <Link href="/library" onClick={() => setFocused(false)}>Browse all 200</Link>
              </div>
            ) : (
              results.map((t, i) => (
                <button
                  key={t.slug}
                  role="option"
                  aria-selected={i === active}
                  className={i === active ? "on" : ""}
                  onMouseEnter={() => setActive(i)}
                  onClick={() => go(t.slug)}
                >
                  <b>{t.company}</b>
                  <span>{t.section}</span>
                </button>
              ))
            )}
          </div>
        )}
      </div>

      <nav className="topnav">
        <div className="cats" ref={menuRef}>
          <button className="cats-btn" aria-expanded={menu === "play"} onClick={() => setMenu(menu === "play" ? null : "play")}>
            Practice <span aria-hidden="true">{menu === "play" ? "▴" : "▾"}</span>
          </button>
          <button className="cats-btn" aria-expanded={menu === "tear"} onClick={() => openMenu(menu === "tear" ? null : "tear")}>
            Teardowns <span aria-hidden="true">{menu === "tear" ? "▴" : "▾"}</span>
          </button>
          {menu === "play" && (
            <div className="mega practice-menu" role="dialog" aria-label="Practice">
              {PRACTICE.map(([href, icon, label, sub]) => (
                <Link key={href} href={href} onClick={close} className="pm-item">
                  <span aria-hidden="true">{icon}</span>
                  <b>{label}</b>
                  <small>{sub}</small>
                </Link>
              ))}
            </div>
          )}
          {menu === "tear" && (
            <div className="mega" role="dialog" aria-label="Library">
              <div className="mega-top">
                <div>
                  <b>Product teardown library: 200 products</b>
                  <span>How each product works, makes money and measures success. Read one after you&rsquo;ve tried the thinking yourself.</span>
                </div>
                <div className="cats-tools">
                  <Link href="/library" onClick={close}>All 200 teardowns</Link>
                  <Link href="/videos" onClick={close}>▶ Video teardowns</Link>
                </div>
              </div>
              <div className={`mega-body ${cat ? "has-cat" : ""}`}>
                <ul className="mega-cats">
                  {menuGroups.map((g) => (
                    <li key={g.id}>
                      <button className={g.id === cur?.id ? "on" : ""} onClick={() => setCat(g.id)} onMouseEnter={() => window.matchMedia("(hover: hover)").matches && setCat(g.id)}>
                        {g.section} <span>{g.items.length}</span>
                      </button>
                    </li>
                  ))}
                </ul>
                {cur && (
                  <div className="mega-items">
                    <button className="mega-back" onClick={() => setCat(null)}>← All categories</button>
                    <div className="mega-head">{cur.section}</div>
                    <ul>
                      {cur.items.map((t) => (
                        <li key={t.slug}>
                          <Link href={`/t/${t.slug}`} onClick={close}>{t.company}</Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
        <Link href="/path" className="mylink" title="Your daily lessons">Path</Link>
        <StreakPill />
        <Link href="/my" className="mylink" title="Your skills, proof page and settings">Progress</Link>
        <AccountLink />
      </nav>
    </div>
  );
}
