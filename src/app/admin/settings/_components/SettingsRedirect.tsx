"use client";

// HatBodol — /admin/settings landing redirect. Settings split
// into Site Info / Texts / Technical, so the old address sends
// the caller to Site Info (basic grant) or Technical
// (technical-only grant). An old #settings-<id> anchor maps to
// the page that card lives on now, and the query string is
// preserved. Client-side because the hash never reaches the
// server.

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { SkeletonSettings } from "@/components/ui";
import { useT2 } from "@/lib/i18n";
import { settingsLandingPage, settingsPage } from "@/lib/settings-pages";
import { settingsAnchorHref } from "./settings-sections";

export default function SettingsRedirect() {
  const x = useT2();
  const router = useRouter();

  useEffect(() => {
    let cancelled = false;
    const hash = window.location.hash.replace("#", "");
    const sectionId = hash.startsWith("settings-")
      ? hash.slice("settings-".length)
      : null;
    const query = window.location.search;
    const go = (access: { basic: boolean; technical: boolean }) => {
      if (cancelled) return;
      const landing = settingsLandingPage(access);
      let target: string;
      if (sectionId) {
        target = settingsAnchorHref(sectionId, access);
        // No access to that anchor's page: land on the page the
        // caller can open instead of bouncing through its guard.
        const anchorPage = pageIdFromHref(target);
        if (
          landing &&
          anchorPage &&
          ((anchorPage === "technical" && !access.technical) ||
            (anchorPage !== "technical" && !access.basic))
        ) {
          target = landing.href;
        }
      } else {
        target = landing?.href ?? settingsPage("site-info").href;
      }
      const [path, anchor] = target.split("#");
      router.replace(`${path}${query}${anchor ? `#${anchor}` : ""}`);
    };
    fetch("/api/auth/totp/status")
      .then((res) => (res.ok ? res.json() : null))
      .then((d: { permissions?: string[] } | null) => {
        const permissions = Array.isArray(d?.permissions)
          ? d.permissions
          : [];
        go({
          basic: permissions.includes("site_settings.basic"),
          technical: permissions.includes("site_settings.technical"),
        });
      })
      .catch(() => go({ basic: true, technical: false }));
    return () => {
      cancelled = true;
    };
  }, [router]);

  return (
    <SkeletonSettings
      label={x("সাইট সেটিংস লোড হচ্ছে", "Loading site settings")}
    />
  );
}

function pageIdFromHref(href: string) {
  if (href.startsWith(settingsPage("technical").href)) return "technical";
  if (href.startsWith(settingsPage("texts").href)) return "texts";
  if (href.startsWith(settingsPage("site-info").href)) return "site-info";
  return null;
}
