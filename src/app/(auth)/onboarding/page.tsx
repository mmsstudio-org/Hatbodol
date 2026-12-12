import type { Metadata } from "next";

export const metadata: Metadata = { title: "শুরু করুন · Get started · হাতবদল" };

import OnboardingClient from "./_components/OnboardingClient";

export default function OnboardingPage() {
  return <OnboardingClient />;
}
