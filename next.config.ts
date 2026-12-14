import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["next.aponabd.com","192.168.19.102", "192.168.19.103", "192.168.19.104"],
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
  async headers() {
    const csp = [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://apis.google.com",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob: https:",
      "font-src 'self' data:",
      "connect-src 'self' https://*.googleapis.com https://*.firebaseio.com wss://*.firebaseio.com https://fcm.googleapis.com https://www.google-analytics.com https://*.google-analytics.com https://*.analytics.google.com https://firebaseinstallations.googleapis.com",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
    ].join("; ");
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "Content-Security-Policy-Report-Only", value: csp },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
        ],
      },
      {
        source: "/api/mcp",
        headers: [{ key: "Referrer-Policy", value: "no-referrer" }],
      },
    ];
  },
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
