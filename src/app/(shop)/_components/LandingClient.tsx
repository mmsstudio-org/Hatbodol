"use client";

import SiteFooter from "@/components/site/SiteFooter";
import LandingHero from "./LandingHero";
import LandingFeatures from "./LandingFeatures";
import LandingHow from "./LandingHow";
import LandingCatalog from "./LandingCatalog";
import LandingAbout from "./LandingAbout";
import LandingSafety from "./LandingSafety";
import LandingPromos from "./LandingPromos";

export default function LandingClient() {
  return (
    <div>
      <LandingHero />
      <LandingFeatures />
      <LandingHow />
      <LandingCatalog />
      <LandingAbout />
      <LandingSafety />
      <LandingPromos />
      <SiteFooter />
    </div>
  );
}
