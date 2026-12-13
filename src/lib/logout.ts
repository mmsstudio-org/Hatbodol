// HatBodol — sign out with push cleanup.
// Removes this browser's push token server-side (and unsubscribes
// it from all_users) while the session is still valid, then signs
// out. Best effort: a removal failure never blocks logout, and if
// the next person signs in on this browser the token row is
// reassigned to them at registration.

"use client";

import { signOut } from "next-auth/react";
import { removePushToken } from "@/lib/push-client";

export async function logoutToHome(): Promise<void> {
  await removePushToken().catch(() => undefined);
  await signOut({ callbackUrl: "/" });
}
