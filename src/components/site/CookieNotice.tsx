"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiGet } from "@/lib/api";
import { useT2 } from "@/lib/i18n";
import { Btn, Icon, LinkBtn } from "@/components/ui";

// HatBadal — first-visit cookie notice. A small, dismissible bar at
// the bottom of the public site, never a modal, so it does not block
// the page. The choice is stored in the browser (localStorage) only:
// no database, no account, and it never shows again in that browser.
// When the admin turns Analytics off there are no Analytics cookies
// to explain, so the bar stays hidden.
const STORAGE_KEY = "hb-cookie-ok";

export default function CookieNotice() {
  const x = useT2();
  // The Analytics on/off toggle comes from Site Settings through
  // /api/site-info, the same read the analytics client uses.
  const { data, isPending } = useQuery({
    queryKey: ["site-info"],
    queryFn: () =>
      apiGet<{ analyticsEnabled?: boolean }>("/api/site-info").catch(
        () => null,
      ),
    staleTime: 60_000,
  });
  // null until the stored choice is read on the client, so a
  // returning visitor never sees a flash of the bar.
  const [ack, setAck] = useState<boolean | null>(null);

  useEffect(() => {
    let stored = false;
    try {
      stored = window.localStorage.getItem(STORAGE_KEY) === "1";
    } catch {
      /* storage blocked: keep the bar until the visitor acts */
    }
    // Reading the saved choice on mount is intentional here.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setAck(stored);
  }, []);

  const analyticsOn = data?.analyticsEnabled !== false;
  if (ack !== false || isPending || !analyticsOn) return null;

  return (
    <div
      role="region"
      aria-label={x("কুকি নোটিশ", "Cookie notice")}
      className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-40 border-t border-line bg-surface shadow-lg lg:bottom-0"
    >
      <div className="container flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <p className="flex items-start gap-2 text-[13.5px] leading-snug text-muted sm:items-center">
          <Icon n="Info" s={17} c="mt-0.5 shrink-0 text-accent sm:mt-0" />
          <span>
            {x(
              "সাইট উন্নত করতে আমরা Analytics cookie ব্যবহার করি। বিস্তারিত আছে গোপনীয়তা নীতিতে।",
              "We use Analytics cookies to improve the site. Details are in the Privacy Policy.",
            )}
          </span>
        </p>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <Btn
            onClick={() => {
              try {
                window.localStorage.setItem(STORAGE_KEY, "1");
              } catch {
                /* ignore storage failures */
              }
              setAck(true);
            }}
          >
            {x("ঠিক আছে", "OK")}
          </Btn>
          <LinkBtn href="/privacy" v="secondary" icon="FileText">
            {x("বিস্তারিত", "Details")}
          </LinkBtn>
        </div>
      </div>
    </div>
  );
}
