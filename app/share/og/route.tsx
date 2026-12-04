import { ImageResponse } from "next/og";
import { readShare, shareText } from "@/lib/share";

export const runtime = "edge";

export async function GET(req: Request) {
  const sp = Object.fromEntries(new URL(req.url).searchParams);
  const p = readShare(sp);
  const t = shareText(p);
  // No emoji in the image: they need an extra font download. Stars become words instead.
  const plain = (x: string) => x.replace(/\p{Extended_Pictographic}/gu, "").replace(/\s+/g, " ").trim();
  const stars = p.k === "kpi" ? ` (${Math.min(3, Math.max(1, Number(p.s) || 1))} of 3 stars)` : "";
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 64, color: "#fff", background: "linear-gradient(135deg, #1e1b4b 0%, #4c1d95 50%, #0f766e 100%)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 30 }}>
          <div style={{ width: 48, height: 48, borderRadius: 12, background: "#0B0B12", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800 }}>P</div>
          prodscope
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
          <div style={{ fontSize: 76, fontWeight: 800, lineHeight: 1.08 }}>{plain(t.title) + stars}</div>
          <div style={{ fontSize: 32, color: "#ddd6fe" }}>{t.sub}</div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 28, color: "#c7d2fe" }}>
          <span>Free practice for aspiring product managers</span>
          <span>{t.cta}</span>
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
