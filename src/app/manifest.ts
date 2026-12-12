// HatBodol — PWA manifest. Icons point at the brand endpoints,
// which redirect to the logo/favicon configured in Site Settings
// (bundled fallback when none is set), so the installed-app icon
// follows Site Settings like every other surface.

import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "হাতবদল · HatBodol",
    short_name: "HatBodol",
    description:
      "HatBodol — a local marketplace design file for students of Mymensingh.",
    start_url: "/",
    display: "standalone",
    background_color: "#FAF7F0",
    theme_color: "#1F5A44",
    icons: [
      {
        src: "/api/brand/favicon",
        sizes: "any",
        purpose: "any",
      },
      {
        src: "/api/brand/logo",
        sizes: "any",
        purpose: "any",
      },
    ],
  };
}
