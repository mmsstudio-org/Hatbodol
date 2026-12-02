"use client";

import { useState } from "react";
import { useT2 } from "@/lib/i18n";
import { NOTIFICATIONS } from "@/lib/data";
import { Btn, Icon } from "@/components/ui";

export default function NotificationsClient() {
  const x = useT2();
  const [read, setRead] = useState<Record<string, boolean>>(
    Object.fromEntries(NOTIFICATIONS.map((n) => [n.id, !n.unread])),
  );

  const unread = Object.values(read).filter((v) => !v).length;

  return (
    <div className="container py-4 md:py-6">
      <div className="max-w-[680px]">
      <div className="pb-2 flex items-center justify-between">
        <h1 className="font-serif font-bold text-[24px] md:text-[28px]">
          {x("বিজ্ঞপ্তি", "Notifications")}
        </h1>
        {unread > 0 && (
          <Btn
            size="sm"
            v="ghost"
            onClick={() =>
              setRead(Object.fromEntries(NOTIFICATIONS.map((n) => [n.id, true])))
            }
          >
            {x("সব পড়া হিসেবে চিহ্নিত করুন", "Mark all as read")}
          </Btn>
        )}
      </div>

      <div className="bg-surface border-y md:border border-line md:rounded-lg overflow-hidden">
        {NOTIFICATIONS.map((n) => {
          const isUnread = !read[n.id];
          return (
            <button
              key={n.id}
              type="button"
              onClick={() => setRead((p) => ({ ...p, [n.id]: true }))}
              className="w-full flex gap-3 px-4 py-3 border-b border-line last:border-0 items-start text-left hover:bg-surface2 cursor-pointer"
            >
              <span className="w-9 h-9 rounded-full bg-surface2 grid place-items-center shrink-0">
                <Icon n={n.icon} s={18} />
              </span>
              <span className="flex-1 text-[14px]">
                {x(n.title[0], n.title[1])}
                <span className="block text-[12px] text-muted">
                  {x(n.time[0], n.time[1])}
                </span>
              </span>
              {isUnread && (
                <span className="w-2.5 h-2.5 rounded-full bg-accent mt-2" />
              )}
            </button>
          );
        })}
      </div>
      </div>
    </div>
  );
}