import type { Metadata } from "next";

export const metadata: Metadata = { title: "হাতবদল · HatBodol · হাতবদল" };

import LandingClient from "./_components/LandingClient";

export default function HomePage() {
  return <LandingClient />;
}
