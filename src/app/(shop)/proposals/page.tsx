import type { Metadata } from "next";

export const metadata: Metadata = { title: "প্রস্তাব · Proposals · হাতবদল" };

import ProposalsClient from "./_components/ProposalsClient";

export default function ProposalsPage() {
  return <ProposalsClient />;
}