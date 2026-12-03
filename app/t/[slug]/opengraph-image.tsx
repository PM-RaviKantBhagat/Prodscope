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
          <svg width="56" height="56" viewBox="0 0 64 64">
            <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#6366F1" /><stop offset="1" stopColor="#A855F7" /></linearGradient></defs>
            <rect x="0.5" y="0.5" width="63" height="63" rx="15" fill="#0B0B12" stroke="#ffffff" strokeOpacity="0.14" />
            <rect x="16" y="13" width="7.5" height="38" rx="3.75" fill="#fff" />
            <circle cx="33.5" cy="26" r="11" fill="none" stroke="#fff" strokeWidth="7.5" />
            <circle cx="33.5" cy="26" r="4" fill="url(#g)" />
          </svg>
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
