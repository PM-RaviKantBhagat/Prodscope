import { ImageResponse } from "next/og";
import { getStore } from "@/lib/store";

export const runtime = "nodejs";
export const alt = "Product teardown on Prodscope";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const clip = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s);

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const t = await getStore().get((await params).slug).catch(() => null);
  const company = t?.company ?? "Product teardown";
  const tagline = clip(t?.report.tagline ?? "Product teardowns for aspiring PMs", 140);
  const north = t?.report.northStar?.metric ? clip(t.report.northStar.metric, 90) : "";

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#000", color: "#fff", padding: 64 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div style={{ width: 52, height: 52, borderRadius: 12, background: "#7C5CFF", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 34, fontWeight: 700 }}>P</div>
          <div style={{ fontSize: 32, letterSpacing: 1 }}>prodscope</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ fontSize: 28, color: "#7C5CFF" }}>PRODUCT TEARDOWN</div>
          <div style={{ fontSize: company.length > 22 ? 76 : 96, fontWeight: 700, lineHeight: 1.05 }}>{company}</div>
          <div style={{ fontSize: 32, color: "#cfcfcf", lineHeight: 1.3 }}>{tagline}</div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 28 }}>
          <div style={{ display: "flex", color: "#fff" }}>{north ? `North star: ${north}` : "Personas, journeys, KPIs, ideas"}</div>
        </div>
      </div>
    ),
    size,
  );
}
