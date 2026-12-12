import type { Metadata } from "next";

export const metadata: Metadata = { title: "মডিউল · Modules · Admin · হাতবদল" };

import AdminModules from "./_components/AdminModules";

export default function AdminModulesPage() {
  return <AdminModules />;
}
