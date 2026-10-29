import type { NextConfig } from "next";

const config: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  // Playwright uses this loopback host; Next.js otherwise blocks its dev HMR channel.
  allowedDevOrigins: ["127.0.0.1"],
};

export default config;
