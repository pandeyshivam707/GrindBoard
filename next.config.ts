import type { NextConfig } from "next";

const config: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  // Playwright uses this loopback host; Next.js otherwise blocks its dev HMR channel.
  allowedDevOrigins: ["127.0.0.1"],
  // OAuth codes and one-time email token hashes must not enter dev request logs.
  logging: { incomingRequests: { ignore: [/\/auth\/(?:callback|confirm)/] } },
};

export default config;
