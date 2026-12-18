"use client";

import type { HomeCopy } from "@/lib/home-copy-client";
import LandingHero from "./LandingHero";
import LandingFeatures from "./LandingFeatures";
import LandingHow from "./LandingHow";
import LandingCatalog from "./LandingCatalog";
import LandingTutors from "./LandingTutors";
import LandingGallery from "./LandingGallery";
import LandingAbout from "./LandingAbout";
import LandingSafety from "./LandingSafety";
import LandingPromos from "./LandingPromos";

// Copy is resolved on the server from Site Settings (defaults in
// src/lib/home-copy.ts) and passed down, so the homepage shows
// the admin copy immediately, in whichever language is active.
export default function LandingClient({ copy }: { copy: HomeCopy }) {
  return (
    <div>
      <LandingHero copy={copy} />
      {/* Live content first: recent books, tutors, other modules,
          categories, then the static story sections. */}
      <LandingCatalog copy={copy} afterBooks={<LandingTutors />} />
      <LandingFeatures copy={copy} />
      <LandingHow copy={copy} />
      <LandingGallery copy={copy} />
      <LandingAbout copy={copy} />
      <LandingSafety copy={copy} />
      <LandingPromos copy={copy} />
    </div>
  );
}
