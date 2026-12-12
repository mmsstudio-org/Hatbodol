import type { Metadata } from "next";

export const metadata: Metadata = { title: "অডিট লগ · Audit Log · Admin · হাতবদল" };

import AdminAudit from "./_components/AdminAudit";

export default function AdminAuditPage() {
  return <AdminAudit />;
}
