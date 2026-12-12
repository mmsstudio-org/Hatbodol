"use client";

import LandingHero from "./LandingHero";
import LandingFeatures from "./LandingFeatures";
import LandingHow from "./LandingHow";
import LandingCatalog from "./LandingCatalog";
import LandingHallOfFame from "./LandingHallOfFame";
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
      <LandingHallOfFame />
      <LandingAbout />
      <LandingSafety />
      <LandingPromos />
    </div>
  );
}
