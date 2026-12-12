import type { Metadata } from "next";

export const metadata: Metadata = { title: "নতুন বই · New Books · Admin · হাতবদল" };

import AdminNewBooks from "./_components/AdminNewBooks";

export default function AdminNewBooksPage() {
  return <AdminNewBooks />;
}
