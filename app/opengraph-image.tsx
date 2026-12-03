import { ImageResponse } from "next/og";

export const alt = "Prodscope: product teardowns for aspiring PMs";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#000", color: "#fff", padding: 64 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div style={{ width: 52, height: 52, borderRadius: 12, background: "#7C5CFF", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 34, fontWeight: 700 }}>P</div>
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
