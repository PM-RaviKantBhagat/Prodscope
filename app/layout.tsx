import type { Metadata, Viewport } from "next";
import Link from "next/link";
import Logo from "@/components/Logo";
import HeaderNav from "@/components/HeaderNav";
import GuestBanner from "@/components/GuestBanner";
import RegisterSW from "@/components/RegisterSW";
import AccountSync from "@/components/AccountSync";
import ConsentGate from "@/components/ConsentGate";
import Track from "@/components/Track";
import AutoSync from "@/components/AutoSync";
import { gameList } from "@/lib/learn/games";
import { SECTION_ORDER, sectionSlug } from "@/lib/sections";
import { getGroups } from "@/lib/gallery";
import "./globals.css";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "Prodscope: the practice gym for product thinking",
  description: "Real PM cases solved step by step with an AI coach, endless drills on 200 products, and the basics explained from your own job. Free, voice-first.",
  applicationName: "Prodscope",
  appleWebApp: { capable: true, title: "Prodscope", statusBarStyle: "black" },
  icons: { apple: "/icons/apple-touch-icon.png" },
};

export const viewport: Viewport = { themeColor: "#000000" };

export const dynamic = "force-dynamic";

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const groups = (await getGroups()).map((g) => ({
    section: g.section,
    id: g.id,
    items: g.items.map((t) => ({ slug: t.slug, company: t.company, category: t.category })),
  }));
  const games = gameList();
  const playGroups = SECTION_ORDER.map((section) => ({
    section,
    id: sectionSlug(section),
    items: games.filter((x) => x.section === section).map((x) => ({ slug: x.slug, company: x.company, category: "" })),
  })).filter((g) => g.items.length > 0);
  return (
    <html lang="en">
      <body>
        <RegisterSW />
        <Track />
        <ConsentGate />
        <AccountSync />
        <AutoSync />
        <header className="topbar">
          <div className="topbar-inner">
            <Link href="/" className="brand">
              <Logo /> <span>prodscope</span>
            </Link>
            <HeaderNav groups={groups} playGroups={playGroups} />
          </div>
        </header>
        <main>
          <GuestBanner />
          {children}
        </main>
        <footer className="site-footer">
          <div>
            <span className="brand"><Logo size={24} /> prodscope</span>
            <span>The practice gym for product thinking.</span>
            <span>Reports are AI-generated from public information and can contain mistakes. Check the assumptions and sources before relying on them.</span>
            <span className="foot-links"><Link href="/privacy">Privacy</Link> · <Link href="/terms">Terms</Link> · <Link href="/contact">Contact and grievances</Link></span>
            <span>© 2026 Firstbeam Labs &nbsp;·&nbsp; Built by Ravi Kant Bhagat. Independent; not affiliated with any company or course mentioned.</span>
          </div>
        </footer>
      </body>
    </html>
  );
}
