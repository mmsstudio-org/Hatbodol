"use client";

import { useT2 } from "@/lib/i18n";
import { Icon } from "@/components/icons";
import { cx, P, Avatar } from "./base";
import { Btn, IconBtn } from "./button";
import { Input } from "./form";
import { LangToggle } from "./tabs";

/* ---------- Navigation ---------- */
export function BottomNav({ active = 0 }: { active?: number }) {
  const x = useT2();
  const it: [string, string][] = [
    ["House", x("হোম", "Home")],
    ["Search", x("খুঁজুন", "Search")],
    ["Plus", x("পোস্ট", "Post")],
    ["Handshake", x("প্রস্তাব", "Proposals")],
    ["User", x("প্রোফাইল", "Profile")],
  ];
  return (
    <nav className="h-16 bg-surface border-t border-line grid grid-cols-5 items-center shrink-0">
      {it.map(([ic, l], i) =>
        i === 2 ? (
          <div key={l} className="grid justify-items-center -mt-5">
            <span className="w-12 h-12 rounded-full bg-accent text-accent-c grid place-items-center border-4 border-surface">
              <Icon n={ic} />
            </span>
            <span className="text-[11px] font-medium text-accent">{l}</span>
          </div>
        ) : (
          <div
            key={l}
            className={cx(
              "grid justify-items-center gap-0.5 min-h-[44px] content-center",
              i === active ? "text-accent" : "text-muted",
            )}
          >
            <Icon n={ic} s={22} />
            <span className="text-[11px] font-medium">{l}</span>
          </div>
        ),
      )}
    </nav>
  );
}

export function TopBar({ title }: { title?: string }) {
  const x = useT2();
  return (
    <header className="h-14 px-3 bg-surface border-b border-line flex items-center gap-2 shrink-0">
      {title ? (
        <>
          <Icon n="ArrowLeft" />
          <h1 className="font-serif font-bold text-[17px] flex-1 truncate">
            {title}
          </h1>
        </>
      ) : (
        <span className="inline-flex items-center gap-1 h-9 px-3 rounded-full border border-line bg-surface2 text-[13px] flex-1 min-w-0">
          <Icon n="MapPin" s={14} c="text-accent" />
          <span className="truncate">
            {x("ময়মনসিংহ > কাচিঝুলি", "Mymensingh > Kachijhuli")}
          </span>
          <Icon n="ChevronDown" s={14} />
        </span>
      )}
      <IconBtn n="Bell" label={x("বিজ্ঞপ্তি", "Notifications")} badge />
      <LangToggle />
    </header>
  );
}

export function TopNav() {
  const x = useT2();
  return (
    <header className="h-16 px-6 bg-surface border-b border-line flex items-center gap-5 shrink-0">
      <div className="font-serif font-bold text-[22px] text-accent flex items-center gap-2">
        <Icon n="Repeat2" s={24} />
        {x("হাতবদল", "HatBodol")}
      </div>
      <span className="inline-flex items-center gap-1 h-9 px-3 rounded-full border border-line bg-surface2 text-[13px]">
        <Icon n="MapPin" s={14} c="text-accent" />
        {x("ময়মনসিংহ > কাচিঝুলি", "Mymensingh > Kachijhuli")}
      </span>
      <div className="flex-1 max-w-xl">
        <Input
          icon="Search"
          ph={x("বই, লেখক বা আইএসবিএন খুঁজুন", "Search books, authors")}
        />
      </div>
      <nav className="flex items-center text-[15px] gap-1">
        {[
          x("হোম", "Home"),
          x("প্রস্তাব", "Proposals"),
          x("আমার বিজ্ঞাপন", "My Listings"),
        ].map((label, i) => (
          <span
            key={label}
            className={cx(
              "px-3 h-11 grid place-items-center",
              i === 0 && "text-accent font-semibold border-b-2 border-accent",
            )}
          >
            {label}
          </span>
        ))}
      </nav>
      <IconBtn n="Bell" label={x("বিজ্ঞপ্তি", "Notifications")} badge />
      <LangToggle />
      <Btn icon="Plus">{x("পোস্ট করুন", "Post")}</Btn>
      <Avatar n={x("রাফি", "Rafi")} />
    </header>
  );
}

export function SideNav({
  items,
  active = 0,
  title,
  sub,
}: {
  items: [string, string, (string | number)?][];
  active?: number;
  title?: string;
  sub?: string;
}) {
  const x = useT2();
  return (
    <aside className="w-60 shrink-0 bg-surface border-r border-line flex flex-col">
      <div className="h-16 px-4 flex items-center gap-2 border-b border-line">
        <Icon n="Repeat2" c="text-accent" />
        <div>
          <div className="font-serif font-bold leading-none">
            {title || x("হাতবদল", "HatBodol")}
          </div>
          <div className="text-[11px] text-muted">{sub}</div>
        </div>
      </div>
      <nav className="p-2 grid gap-0.5">
        {items.map(([ic, l, b], i) => (
          <button
            type="button"
            key={l}
            className={cx(
              "h-11 px-3 rounded-[6px] flex items-center gap-3 text-[14px] text-left cursor-pointer",
              i === active
                ? "bg-accent-s text-accent font-semibold"
                : "text-ink hover:bg-surface2",
            )}
          >
            <Icon n={ic} s={18} />
            <span className="flex-1">{l}</span>
            {b !== undefined && (
              <span className="text-[11px] bg-bad text-bad-c rounded-full px-1.5 min-w-5 text-center">
                <P v={b} />
              </span>
            )}
          </button>
        ))}
      </nav>
    </aside>
  );
}
