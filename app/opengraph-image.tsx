import { ImageResponse } from "next/og";

export const alt = "Prodscope: product teardowns for aspiring PMs";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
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
          <div style={{ fontSize: 88, fontWeight: 700, lineHeight: 1.05 }}>Tear down any product like a PM.</div>
          <div style={{ fontSize: 32, color: "#cfcfcf" }}>200 teardowns, games and interview practice. Free.</div>
        </div>
        <div style={{ fontSize: 28, color: "#7C5CFF" }}>Built for aspiring product managers</div>
      </div>
    ),
    size,
  );
}
