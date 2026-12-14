import type { Metadata } from "next";
import AdminTutors from "./_components/AdminTutors";

export const metadata: Metadata = { title: "টিউটর · Tutors · Admin · হাতবদল" };
export const instant = false;

export default function AdminTutorsPage() {
  return <AdminTutors />;
}
