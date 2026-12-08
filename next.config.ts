import type { NextConfig } from "next";

/** Security headers on every response. Kept compatible with Next's inline scripts and the YouTube embeds on /videos. */
const securityHeaders = [
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "microphone=(self), camera=(), geolocation=(), payment=(), usb=(), interest-cohort=()" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'; upgrade-insecure-requests" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];

const config: NextConfig = {
  poweredByHeader: false,
  // Features retired in the simplification send people to the closest thing that replaced them.
  async redirects() {
    const to = (source: string, destination: string) => ({ source, destination, permanent: false });
    return [
      to("/path/:rest*", "/train"),
      to("/path", "/train"),
      to("/today", "/train"),
      to("/graduate", "/train"),
      to("/kpi/:rest*", "/drills/equation"),
      to("/kpi", "/drills/equation"),
      to("/rca/:rest*", "/drills/rootcause"),
      to("/rca", "/drills/rootcause"),
      to("/play/:rest*", "/cases"),
      to("/play", "/cases"),
      to("/build/:rest*", "/cases"),
      to("/build", "/cases"),
      to("/learn/:rest*", "/basics"),
      to("/learn", "/basics"),
      to("/practice", "/drills"),
      to("/cards/:rest*", "/library"),
      to("/compare", "/library"),
      to("/videos", "/library"),
      to("/share/:rest*", "/"),
      to("/share", "/"),
    ];
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      { source: "/api/:path*", headers: [{ key: "Cache-Control", value: "no-store" }] },
      { source: "/admin/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }, { key: "Cache-Control", value: "no-store" }] },
      { source: "/p/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex" }] },
    ];
  },
};

export default config;
