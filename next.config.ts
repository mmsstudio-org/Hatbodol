import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["next.aponabd.com", "192.168.19.103:3000", "192.168.19.104:3000"],
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  // The configured favicon (Site Settings) must win over the
  // static src/app/favicon.ico file convention, which otherwise
  // overrides metadata icons. Redirects run before the
  // filesystem, so /favicon.ico loads the brand endpoint, which
  // redirects on to the configured favicon (bundled fallback when
  // none is set).
  async redirects() {
    return [
      {
        source: "/favicon.ico",
        destination: "/api/brand/favicon",
        permanent: false,
      },
      {
        source: "/apple-touch-icon.png",
        destination: "/api/brand/favicon",
        permanent: false,
      },
      {
        source: "/apple-touch-icon-precomposed.png",
        destination: "/api/brand/favicon",
        permanent: false,
      },
    ];
  },
  images: {
    // Google Drive thumbnails only. Storage hosts are dynamic and
    // admin-configured, so no wildcard hostname is allowed here.
    remotePatterns: [
      {
        protocol: "https",
        hostname: "drive.google.com",
        pathname: "/thumbnail",
      },
    ],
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
