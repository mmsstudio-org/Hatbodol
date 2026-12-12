import type { Metadata } from "next";

export const metadata: Metadata = { title: "ব্যবহারকারী · Users · Admin · হাতবদল" };

import AdminUsers from "./_components/AdminUsers";

export default function AdminUsersPage() {
  return <AdminUsers />;
}
