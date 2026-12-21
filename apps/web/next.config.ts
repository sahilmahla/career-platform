import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-DNS-Prefetch-Control", value: "on" },
  { key: "Permissions-Policy", value: "camera=(), geolocation=(), payment=(), usb=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];

const nextConfig: NextConfig = {
  // Portable standalone build: deploy anywhere (Docker, VPS, Coolify, Fly.io).
  output: "standalone",
  outputFileTracingIncludes: {
    "/api/jobs": ["./.cache/jobs-snapshot.json.gz"],
    "/jobs/[id]": ["./.cache/jobs-snapshot.json.gz"],
  },
  compress: true,
  poweredByHeader: false,
  reactStrictMode: true,
  async redirects() {
    return [
      {
        source: "/roadmap",
        destination: "/coach",
        permanent: true,
      },
      {
        source: "/skillmap",
        destination: "/coach",
        permanent: true,
      },
    ];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
