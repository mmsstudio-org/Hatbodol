// HatBadal — PWA manifest. Icons point at the brand endpoints,
// which redirect to the logo/favicon configured in Site Settings
// (bundled fallback when none is set), so the installed-app icon
// follows Site Settings like every other surface.

import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "হাতবদল — বই, টিউটর আর পড়াশোনার সব দরকার এক জায়গায়",
    short_name: "HatBadal",
    description:
      "HatBadal (হাতবদল), a Bangladesh-based marketplace for students to buy and sell used books, find tutors and more, face to face, with no commission.",
    lang: "bn",
    dir: "ltr",
    id: "/",
    start_url: "/",
    scope: "/",
    display: "standalone",
    categories: ["shopping", "education", "lifestyle"],
    background_color: "#FAF7F0",
    theme_color: "#1F5A44",
    icons: [
      {
        src: "/api/brand/favicon",
        sizes: "512x512",
        type: "image/png",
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
