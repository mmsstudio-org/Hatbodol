import type { Metadata } from "next";

export const metadata: Metadata = { title: "রোল · Roles · Admin · হাতবদল" };

import RolesClient from "./_components/RolesClient";

export default function AdminRolesPage() {
  return <RolesClient />;
}
