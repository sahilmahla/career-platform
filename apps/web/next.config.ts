import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Portable standalone build: deploy anywhere (Cloudflare, Docker, Oracle VM, Coolify, Fly.io).
  output: "standalone",
  poweredByHeader: false,
  reactStrictMode: true,
};

export default nextConfig;
