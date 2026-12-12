import type { Metadata } from "next";

export const metadata: Metadata = { title: "পুরনো বই · Used Books · হাতবদল" };

import { redirect } from "next/navigation";

/** Friendly alias: /old-books points to the used-book marketplace. */
export default function OldBooksAliasPage() {
  redirect("/listings");
}
