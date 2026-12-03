import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["next.aponabd.com", "192.168.19.103:3000", "192.168.19.104:3000"],
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
