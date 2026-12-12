import type { Metadata } from "next";

export const metadata: Metadata = { title: "বিজ্ঞপ্তি · Notifications · হাতবদল" };

import NotificationsClient from "./_components/NotificationsClient";

export default function NotificationsPage() {
  return <NotificationsClient />;
}
