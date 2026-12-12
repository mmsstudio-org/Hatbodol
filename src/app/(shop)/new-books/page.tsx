import type { Metadata } from "next";

export const metadata: Metadata = { title: "নতুন বই · New Books · হাতবদল" };

import ModuleGate from "@/components/site/ModuleGate";
import NewBooksClient from "./_components/NewBooksClient";

export default function NewBooksPage() {
  return (
    <ModuleGate moduleKey="new_books">
      <NewBooksClient />
    </ModuleGate>
  );
}
