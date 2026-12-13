// HatBodol — Firebase Analytics tracker.
// Mounted once inside Providers: SPA page views, session user
// properties, and the login/sign_up event for a sign-in that was
// started in this browser. No name, email, phone or address is
// ever sent; see src/lib/analytics.ts for the sanitising rules.

"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  clearAnalyticsUserProperties,
  refreshAnalyticsSetting,
  setAnalyticsUserProperties,
  trackEvent,
  trackPageView,
} from "@/lib/analytics";

export const PENDING_AUTH_KEY = "hb_analytics_pending_auth_at";

interface AnalyticsContext {
  role: string;
  language: string;
  theme: string;
  homeAreaSlug: string | null;
  phoneVerified: boolean;
  accountCreatedAt: string;
  onboardingDone: boolean;
}

function normalizedRole(role: string | undefined): string {
  if (role === "SUPER_ADMIN") return "super_admin";
  if (role === "ADMIN") return "admin";
  return "user";
}

export default function AnalyticsTracker({
  lang,
  theme,
}: {
  lang: string;
  theme: string;
}) {
  const pathname = usePathname();
  const { data: session, status } = useSession();
  const previousStatus = useRef(status);
  const contextUserId = useRef<string | null>(null);
  const userId = session?.user?.id ?? null;
  const sessionRole = (
    session?.user as { role?: string } | undefined
  )?.role;
  const sessionPhoneVerified = (
    session?.user as { phoneVerified?: boolean } | undefined
  )?.phoneVerified;

  // SPA page views. Query strings are deliberately not sent, so
  // search text or tokens in a URL can never leak into Analytics.
  useEffect(() => {
    refreshAnalyticsSetting();
    const timer = window.setTimeout(() => {
      trackPageView(pathname || "/", document.title);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [pathname]);

  // Language/theme are safe user properties for guests and users.
  useEffect(() => {
    setAnalyticsUserProperties({ language: lang, theme });
  }, [lang, theme]);

  // Authenticated context: role, home area slug, phone verified.
  // The context endpoint returns only these non-PII fields.
  useEffect(() => {
    if (status !== "authenticated" || !userId) return;
    if (contextUserId.current === userId) return;
    contextUserId.current = userId;
    let cancelled = false;
    fetch("/api/analytics/context", {
      cache: "no-store",
      credentials: "same-origin",
    })
      .then(async (res) =>
        res.ok ? ((await res.json()) as AnalyticsContext) : null,
      )
      .then((context) => {
        if (cancelled || !context) return;
        setAnalyticsUserProperties({
          role: normalizedRole(context.role),
          language: lang,
          theme,
          home_area_slug: context.homeAreaSlug,
          phone_verified: context.phoneVerified,
        });

        // login/sign_up only for a sign-in started in this
        // browser (the login button stamps PENDING_AUTH_KEY).
        // A restored session on reload is not a new login.
        let pendingAt = 0;
        try {
          pendingAt = Number(
            window.localStorage.getItem(PENDING_AUTH_KEY) ?? 0,
          );
          if (pendingAt) {
            window.localStorage.removeItem(PENDING_AUTH_KEY);
          }
        } catch {
          pendingAt = 0;
        }
        if (pendingAt > 0 && Date.now() - pendingAt < 30 * 60 * 1000) {
          const createdAt = Date.parse(context.accountCreatedAt);
          const isNewAccount =
            Number.isFinite(createdAt) &&
            Date.now() - createdAt < 30 * 60 * 1000;
          trackEvent(isNewAccount ? "sign_up" : "login", {
            method: "google",
          });
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
    // lang/theme have their own effect above; context loads once
    // per signed-in user.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, userId]);

  // Session values can change without a context refetch (for
  // example phone verification), so keep the safe properties
  // current from the session too.
  useEffect(() => {
    if (status !== "authenticated") return;
    setAnalyticsUserProperties({
      role: normalizedRole(sessionRole),
      phone_verified: Boolean(sessionPhoneVerified),
    });
  }, [status, sessionRole, sessionPhoneVerified]);

  // Clear account properties on logout. Language/theme stay,
  // because they describe this browser, not the account.
  useEffect(() => {
    if (
      previousStatus.current === "authenticated" &&
      status === "unauthenticated"
    ) {
      clearAnalyticsUserProperties();
      contextUserId.current = null;
    }
    previousStatus.current = status;
  }, [status]);

  return null;
}
