"use client";

import { ReactNode, useEffect, useState } from "react";
import Link from "next/link";
import {
  useLang,
  useT2,
  useBi,
  useSetLang,
  num,
  fix,
  type Bi,
} from "@/lib/i18n";
import { useTheme, type Theme } from "@/components/providers";
import { Icon } from "./icons";

export type St = "default" | "hover" | "focus" | "disabled" | "error";

const cx = (...a: (string | false | undefined)[]) => a.filter(Boolean).join(" ");

export { Icon };

export const P = ({ v }: { v: string | number }) => {
  const l = useLang();
  return <>{num(v, l)}</>;
};

export const Tx = ({ bn, en }: { bn: string; en?: string }) => {
  const l = useLang();
  return <>{fix(l === "bn" || !en ? bn : en, l)}</>;
};

const ring = (s: St) =>
  s === "focus" ? "outline-2 outline-offset-2 outline-accent" : "";

/* ---------- Buttons ---------- */
export function Btn({
  v = "primary",
  size = "md",
  st = "default",
  icon,
  children,
  full,
  onClick,
  type = "button",
}: {
  v?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
  st?: St;
  icon?: string;
  children?: ReactNode;
  full?: boolean;
  onClick?: () => void;
  type?: "button" | "submit";
}) {
  const base = {
    primary: "bg-accent text-accent-c hover:bg-accent-h",
    secondary: "bg-surface text-ink border border-line hover:bg-surface2",
    ghost: "text-accent hover:bg-accent-s",
    danger: "bg-bad text-white hover:brightness-90",
  }[v];
  const hov =
    st === "hover"
      ? {
          primary: "bg-accent-h",
          secondary: "bg-surface2",
          ghost: "bg-accent-s",
          danger: "brightness-90",
        }[v]
      : "";
  const sz = {
    sm: "h-8 px-3 text-[13px]",
    md: "h-11 px-4 text-[15px]",
    lg: "h-12 px-6 text-base",
  }[size];
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={st === "disabled"}
      className={cx(
        "inline-flex items-center justify-center gap-2 rounded-[6px] font-semibold whitespace-nowrap transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed",
        base,
        hov,
        sz,
        full && "w-full",
        ring(st),
      )}
    >
      {icon && <Icon n={icon} s={size === "sm" ? 16 : 18} />}
      {children}
    </button>
  );
}

export function LinkBtn({
  href,
  v = "primary",
  size = "md",
  icon,
  children,
  full,
  className,
  onClick,
}: {
  href: string;
  v?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
  icon?: string;
  children?: ReactNode;
  full?: boolean;
  className?: string;
  onClick?: () => void;
}) {
  const base = {
    primary: "bg-accent text-accent-c hover:bg-accent-h",
    secondary: "bg-surface text-ink border border-line hover:bg-surface2",
    ghost: "text-accent hover:bg-accent-s",
    danger: "bg-bad text-white hover:brightness-90",
  }[v];
  const sz = {
    sm: "h-8 px-3 text-[13px]",
    md: "h-11 px-4 text-[15px]",
    lg: "h-12 px-6 text-base",
  }[size];
  return (
    <Link
      href={href}
      onClick={onClick}
      className={cx(
        "inline-flex items-center justify-center gap-2 rounded-[6px] font-semibold whitespace-nowrap transition-colors cursor-pointer",
        base,
        sz,
        full && "w-full",
        className,
      )}
    >
      {icon && <Icon n={icon} s={size === "sm" ? 16 : 18} />}
      {children}
    </Link>
  );
}

export const IconBtn = ({
  n,
  st = "default",
  label,
  badge,
}: {
  n: string;
  st?: St;
  label: string;
  badge?: boolean;
}) => (
  <button
    type="button"
    aria-label={label}
    disabled={st === "disabled"}
    className={cx(
      "relative w-11 h-11 grid place-items-center rounded-[6px] text-ink hover:bg-surface2 disabled:opacity-45 cursor-pointer",
      st === "hover" && "bg-surface2",
      ring(st),
    )}
  >
    <Icon n={n} />
    {badge && (
      <span className="absolute top-2.5 right-2.5 w-2 h-2 rounded-full bg-bad" />
    )}
  </button>
);

/* ---------- Form ---------- */
const fieldBorder = (s: St) =>
  s === "error"
    ? "border-bad"
    : s === "focus"
      ? "border-accent ring-2 ring-accent/30"
      : s === "hover"
        ? "border-muted"
        : "border-line";

export function Field({
  label,
  hint,
  err,
  children,
}: {
  label?: string;
  hint?: string;
  err?: string;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="block text-[13px] font-medium mb-1">{label}</span>
      {children}
      {err ? (
        <span className="flex items-center gap-1 text-[13px] text-bad mt-1">
          <Icon n="CircleAlert" s={14} />
          {err}
        </span>
      ) : hint ? (
        <span className="block text-[13px] text-muted mt-1">{hint}</span>
      ) : null}
    </label>
  );
}

export const Input = ({
  ph,
  val,
  st = "default",
  icon,
}: {
  ph?: string;
  val?: string;
  st?: St;
  icon?: string;
}) => (
  <div
    className={cx(
      "flex items-center gap-2 h-11 px-3 rounded-lg bg-surface border",
      fieldBorder(st),
      st === "disabled" && "opacity-45 bg-surface2",
    )}
  >
    {icon && <Icon n={icon} s={18} c="text-muted" />}
    <input
      disabled={st === "disabled"}
      defaultValue={val}
      placeholder={ph}
      className="flex-1 bg-transparent outline-none min-w-0 text-[15px] placeholder:text-muted"
    />
  </div>
);

export function TextArea({
  ph,
  max = 300,
  st = "default",
}: {
  ph?: string;
  max?: number;
  st?: St;
}) {
  const [v, setV] = useState("");
  return (
    <div>
      <textarea
        value={v}
        onChange={(e) => setV(e.target.value.slice(0, max))}
        disabled={st === "disabled"}
        placeholder={ph}
        rows={3}
        className={cx(
          "w-full p-3 rounded-lg bg-surface border outline-none text-[15px] placeholder:text-muted resize-none",
          fieldBorder(st),
          st === "disabled" && "opacity-45",
        )}
      />
      <div className="text-right text-[12px] text-muted">
        <P v={v.length} />/<P v={max} />
      </div>
    </div>
  );
}

export const Select = ({ val, st = "default" }: { val: string; st?: St }) => (
  <button
    type="button"
    disabled={st === "disabled"}
    className={cx(
      "w-full flex items-center justify-between h-11 px-3 rounded-lg bg-surface border text-left cursor-pointer",
      fieldBorder(st),
      st === "disabled" && "opacity-45",
    )}
  >
    <span className="text-[15px]">{val}</span>
    <Icon n="ChevronDown" s={18} c="text-muted" />
  </button>
);

export function NativeSelect({
  value,
  onChange,
  options,
  className,
  ariaLabel,
}: {
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  className?: string;
  ariaLabel?: string;
}) {
  return (
    <div className={cx("relative", className)}>
      <select
        aria-label={ariaLabel}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full h-11 pl-3 pr-9 rounded-lg bg-surface border border-line text-[15px] outline-none cursor-pointer appearance-none"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <Icon
        n="ChevronDown"
        s={18}
        c="text-muted absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
      />
    </div>
  );
}

export function CascadeLocation() {
  const x = useT2();
  const lang = useLang();
  const [division, setDivision] = useState("mymensingh");
  const [district, setDistrict] = useState("mymensingh");
  const [upazila, setUpazila] = useState("sadar");
  const [area, setArea] = useState("kachijhuli");

  const divisions = [
    { value: "mymensingh", label: x("ময়মনসিংহ", "Mymensingh") },
    { value: "dhaka", label: x("ঢাকা", "Dhaka") },
  ];
  const districts = [
    { value: "mymensingh", label: x("ময়মনসিংহ", "Mymensingh") },
    { value: "bhaluka", label: x("ভালুকা", "Bhaluka") },
    { value: "trishal", label: x("ত্রিশাল", "Trishal") },
  ];
  const upazilas = [
    { value: "sadar", label: x("ময়মনসিংহ সদর", "Mymensingh Sadar") },
    { value: "trishal", label: x("ত্রিশাল", "Trishal") },
  ];
  const areas = [
    { value: "kachijhuli", label: x("কাচিঝুলি", "Kachijhuli") },
    { value: "ganginarpar", label: x("গাঙ্গিনারপাড়", "Ganginarpar") },
    { value: "charpara", label: x("চরপাড়া", "Charpara") },
    { value: "townhall", label: x("টাউন হল", "Town Hall") },
    { value: "bau", label: x("বাউ ক্যাম্পাস", "BAU Campus") },
  ];

  const rows: [string, string, { value: string; label: string }[], (v: string) => void][] = [
    [`${num(1, lang)}. ${x("বিভাগ", "Division")}`, division, divisions, setDivision],
    [`${num(2, lang)}. ${x("জেলা", "District")}`, district, districts, setDistrict],
    [`${num(3, lang)}. ${x("উপজেলা", "Upazila")}`, upazila, upazilas, setUpazila],
    [`${num(4, lang)}. ${x("এলাকা", "Area")}`, area, areas, setArea],
  ];

  return (
    <div className="grid gap-3">
      {rows.map(([label, value, options, onChange]) => (
        <Field key={label} label={label}>
          <NativeSelect
            value={value}
            onChange={onChange}
            options={options}
            ariaLabel={label}
          />
        </Field>
      ))}
    </div>
  );
}

export const Chip = ({
  children,
  on: initialOn,
  icon,
  st = "default",
  kind = "filter",
  onClick,
}: {
  children: ReactNode;
  on?: boolean;
  icon?: string;
  st?: St;
  kind?: "filter" | "category";
  onClick?: () => void;
}) => {
  const [on, setOn] = useState(!!initialOn);
  const active = initialOn ?? on;
  return (
    <button
      type="button"
      disabled={st === "disabled"}
      onClick={() => {
        setOn((v) => !v);
        onClick?.();
      }}
      className={cx(
        "inline-flex items-center gap-1 rounded-full px-3 h-8 text-[13px] border whitespace-nowrap cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed",
        active
          ? "bg-accent text-accent-c border-accent"
          : kind === "category"
            ? "bg-accent-s text-accent border-transparent"
            : "bg-surface text-ink border-line",
        st === "hover" && !active && "bg-surface2",
        ring(st),
      )}
    >
      {icon && <Icon n={icon} s={14} />}
      {children}
    </button>
  );
};

export const Switch = ({
  on,
  st = "default",
  onChange,
}: {
  on?: boolean;
  st?: St;
  onChange?: (v: boolean) => void;
}) => {
  const [internal, setInternal] = useState(!!on);
  const controlled = onChange !== undefined;
  const v = controlled ? !!on : internal;
  return (
    <button
      type="button"
      role="switch"
      aria-checked={v}
      disabled={st === "disabled"}
      onClick={() => {
        if (!controlled) setInternal(!v);
        onChange?.(!v);
      }}
      className={cx(
        "w-11 h-6 rounded-full p-0.5 transition-colors cursor-pointer disabled:opacity-45",
        v ? "bg-accent" : "bg-line",
        ring(st),
      )}
    >
      <span
        className={cx(
          "block w-5 h-5 rounded-full bg-white transition-transform",
          v && "translate-x-5",
        )}
      />
    </button>
  );
};

export const Check = ({
  label,
  on,
  st = "default",
}: {
  label: string;
  on?: boolean;
  st?: St;
}) => {
  const [v, setV] = useState(!!on);
  return (
    <label
      role="checkbox"
      aria-checked={v}
      onClick={(e) => {
        e.preventDefault();
        setV((prev) => !prev);
      }}
      className={cx(
        "flex items-center gap-2 min-h-[44px] cursor-pointer",
        st === "disabled" && "opacity-45",
      )}
    >
      <span
        className={cx(
          "w-5 h-5 shrink-0 rounded-[4px] border grid place-items-center",
          v
            ? "bg-accent border-accent text-accent-c"
            : st === "error"
              ? "border-bad"
              : "border-muted bg-surface",
          ring(st),
        )}
      >
        {v && <Icon n="Check" s={14} />}
      </span>
      <span className="text-[15px]">{label}</span>
    </label>
  );
};

export const Radio = ({
  label,
  on,
  st = "default",
}: {
  label: string;
  on?: boolean;
  st?: St;
}) => {
  const [v, setV] = useState(!!on);
  return (
    <button
      type="button"
      disabled={st === "disabled"}
      onClick={() => setV(true)}
      className={cx(
        "flex items-center gap-2 min-h-[44px] cursor-pointer text-left disabled:opacity-45",
      )}
    >
      <span
        className={cx(
          "w-5 h-5 rounded-full border grid place-items-center",
          v ? "border-accent" : "border-muted",
          ring(st),
        )}
      >
        {v && <span className="w-2.5 h-2.5 rounded-full bg-accent" />}
      </span>
      <span className="text-[15px]">{label}</span>
    </button>
  );
};

export function Tabs({
  items,
  active = 0,
  counts,
  onChange,
}: {
  items: string[];
  active?: number;
  counts?: number[];
  onChange?: (i: number) => void;
}) {
  const [a, setA] = useState(active);
  return (
    <div className="flex border-b border-line overflow-x-auto">
      {items.map((t, i) => (
        <button
          type="button"
          key={t}
          onClick={() => {
            setA(i);
            onChange?.(i);
          }}
          className={cx(
            "h-11 px-4 text-[15px] font-medium whitespace-nowrap border-b-2 -mb-px cursor-pointer",
            a === i
              ? "border-accent text-accent"
              : "border-transparent text-muted hover:text-ink",
          )}
        >
          {t}
          {counts && (
            <span className="ml-1 text-[13px]">
              <P v={counts[i]} />
            </span>
          )}
        </button>
      ))}
    </div>
  );
}

export function Segmented({
  items,
  active = 0,
  onChange,
}: {
  items: string[];
  active?: number;
  onChange?: (i: number) => void;
}) {
  const [a, setA] = useState(active);
  return (
    <div className="inline-flex p-0.5 rounded-lg bg-surface2 border border-line">
      {items.map((t, i) => (
        <button
          type="button"
          key={t}
          onClick={() => {
            setA(i);
            onChange?.(i);
          }}
          className={cx(
            "h-9 px-3 rounded-[6px] text-[14px] font-medium cursor-pointer whitespace-nowrap",
            a === i ? "bg-surface text-ink border border-line" : "text-muted",
          )}
        >
          {t}
        </button>
      ))}
    </div>
  );
}

export function ThemeSwitcher({
  value,
  onChange,
}: {
  value?: Theme;
  onChange?: (v: Theme) => void;
}) {
  const { theme, setTheme } = useTheme();
  const x = useT2();
  const [mounted, setMounted] = useState(false);
  // Mark the client as mounted so the persisted theme does not cause a
  // hydration mismatch on the active-state styling.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setMounted(true), []);
  const current = value ?? (mounted ? theme : "light");
  const change = onChange ?? setTheme;
  const items: [Theme, string, string, string][] = [
    ["light", "Sun", x("লাইট", "Light"), "Light"],
    ["dark", "Moon", x("ডার্ক", "Dark"), "Dark"],
  ];
  return (
    <div className="inline-flex p-0.5 rounded-lg bg-surface2 border border-line">
      {items.map(([k, ic, l]) => (
        <button
          type="button"
          key={k}
          onClick={() => change(k)}
          className={cx(
            "h-9 px-3 rounded-[6px] text-[13px] font-medium inline-flex items-center gap-1 cursor-pointer",
            current === k ? "bg-surface text-ink border border-line" : "text-muted",
          )}
        >
          <Icon n={ic} s={15} />
          {l}
        </button>
      ))}
    </div>
  );
}

export const LangToggle = ({
  lang,
  onChange,
}: {
  lang?: "bn" | "en";
  onChange?: (l: "bn" | "en") => void;
}) => {
  const active = useLang();
  const setLang = useSetLang();
  const current = lang ?? active;
  const change = onChange ?? setLang;
  return (
    <div className="inline-flex h-8 rounded-[6px] border border-line overflow-hidden text-[13px] font-semibold">
      {(["bn", "en"] as const).map((k) => (
        <button
          type="button"
          key={k}
          onClick={() => change(k)}
          className={cx(
            "px-2.5 cursor-pointer",
            current === k ? "bg-accent text-accent-c" : "bg-surface text-muted",
          )}
        >
          {k === "bn" ? "BN" : "EN"}
        </button>
      ))}
    </div>
  );
};

/* ---------- Badges ---------- */
const tone = {
  ok: "bg-accent-s text-ok",
  warn: "bg-warn-s text-warn",
  bad: "bg-bad-s text-bad",
  info: "bg-info-s text-info",
  mute: "bg-surface2 text-muted",
  acc: "bg-accent-s text-accent",
};

export const Badge = ({
  t = "mute",
  icon,
  children,
}: {
  t?: keyof typeof tone;
  icon?: string;
  children: ReactNode;
}) => (
  <span
    className={cx(
      "inline-flex items-center gap-1 rounded-[4px] px-2 h-6 text-[12px] font-semibold whitespace-nowrap",
      tone[t],
    )}
  >
    {icon && <Icon n={icon} s={12} />}
    {children}
  </span>
);

export const STATUS: Record<
  string,
  [keyof typeof tone, string, string, string]
> = {
  active: ["ok", "সক্রিয়", "Active", "CircleCheck"],
  reserved: ["warn", "রিজার্ভড", "Reserved", "Lock"],
  sold: ["mute", "বিক্রি হয়েছে", "Sold", "BadgeCheck"],
  assumed: ["mute", "বিক্রি ধরা হয়েছে", "Assumed Sold", "Clock"],
  expired: ["bad", "মেয়াদ শেষ", "Expired", "CalendarX"],
  review: ["info", "পর্যালোচনায়", "Under Review", "Hourglass"],
};

export const Status = ({ k }: { k: string }) => {
  const l = useLang();
  const item = STATUS[k] ?? STATUS.active;
  const [t, bn, en, ic] = item;
  return (
    <Badge t={t} icon={ic}>
      {l === "bn" ? bn : en}
    </Badge>
  );
};

export const Cond = ({ k }: { k: "new" | "good" | "fair" }) => {
  const x = useT2();
  const m = {
    new: [x("নতুনের মতো", "Like new"), "ok"],
    good: [x("ভালো", "Good"), "info"],
    fair: [x("মোটামুটি", "Fair"), "warn"],
  } as const;
  return <Badge t={m[k][1] as keyof typeof tone}>{m[k][0]}</Badge>;
};

export const Verif = ({ lv }: { lv: 0 | 1 | 2 }) => {
  const l = useLang();
  const bn = ["স্তর ০ · গুগল", "স্তর ১ · ফোন", "স্তর ২ · আইডি"];
  const en = ["L0 Google", "L1 Phone", "L2 ID"];
  const icons = ["Mail", "Phone", "ShieldCheck"];
  const t = lv === 2 ? "ok" : lv === 1 ? "acc" : "mute";
  return (
    <Badge t={t} icon={icons[lv]}>
      {l === "bn" ? bn[lv] : en[lv]}
    </Badge>
  );
};

/* ---------- Book cover placeholder ---------- */
const COVERS = [
  ["#2E5E4E", "#E8D9A8"],
  ["#8A3B2A", "#F2E3C6"],
  ["#2F4B6E", "#EADFC0"],
  ["#6B5A2A", "#F4ECD0"],
  ["#3B2F44", "#E6D8C3"],
];

export function Book({
  title,
  i = 0,
  small,
}: {
  title: string;
  i?: number;
  small?: boolean;
}) {
  const [bg, fg] = COVERS[i % 5];
  return (
    <div
      className="w-full h-full relative overflow-hidden"
      style={{ background: `color-mix(in srgb, ${bg} 18%, #D9CFB8)` }}
    >
      <div className="absolute inset-0 grid place-items-center">
        <div
          className="relative h-[78%] aspect-[3/4] rounded-[2px] flex"
          style={{ background: bg, boxShadow: "3px 3px 0 rgba(0,0,0,.18)" }}
        >
          <div
            className="w-[10%] h-full"
            style={{ background: "rgba(0,0,0,.25)" }}
          />
          <div
            className="flex-1 p-[8%] flex flex-col justify-between"
            style={{ color: fg }}
          >
            <div
              className={cx(
                "font-serif font-bold leading-tight",
                small ? "text-[8px]" : "text-[12px]",
              )}
            >
              {title}
            </div>
            <div
              className="h-px w-1/2"
              style={{ background: fg, opacity: 0.6 }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------- Listing card ---------- */
export interface L {
  id: string;
  t: string;
  a: string;
  cat: Bi;
  c: "new" | "good" | "fair";
  p: number;
  o?: number;
  area: Bi;
  ago: Bi;
  i: number;
  status: "active" | "reserved" | "sold" | "expired" | "review";
}

export interface Listing extends L {
  desc: Bi;
  edition: Bi;
  sellerName: Bi;
  sellerDeals: number;
  sellerLevel: 0 | 1 | 2;
}

export const Price = ({
  p,
  o,
  big,
}: {
  p: number;
  o?: number;
  big?: boolean;
}) => {
  const l = useLang();
  const pct = o ? Math.round((1 - p / o) * 100) : 0;
  return (
    <div className="flex items-baseline gap-2 flex-wrap">
      <span
        className={cx(
          "font-serif font-bold",
          big ? "text-[28px]" : "text-[18px]",
        )}
      >
        ৳<P v={p} />
      </span>
      {o && (
        <>
          <s className="text-[13px] text-muted">
            ৳<P v={o} />
          </s>
          <Badge t="ok">
            {l === "bn" ? `${num(pct, l)}% কম` : `${pct}% off`}
          </Badge>
        </>
      )}
    </div>
  );
};

export function ListingCard({
  d,
  list,
  status,
  fav: initialFav,
  href,
}: {
  d: L;
  list?: boolean;
  status?: string;
  fav?: boolean;
  href?: string;
}) {
  const x = useT2();
  const bi = useBi();
  const [fav, setFav] = useState(!!initialFav);
  const title = (
    <h3 className="text-[15px] font-semibold leading-snug line-clamp-2">
      {d.t}
    </h3>
  );
  return (
    <article
      className={cx(
        "bg-surface border border-line rounded-lg overflow-hidden flex transition-shadow hover:shadow-sm",
        list ? "flex-row" : "flex-col",
      )}
    >
      <div
        className={cx(
          "relative aspect-[4/3] shrink-0",
          list ? "w-32" : "w-full",
        )}
      >
        {href ? (
          <Link href={href} className="block w-full h-full">
            <Book title={d.t} i={d.i} small={list} />
          </Link>
        ) : (
          <Book title={d.t} i={d.i} small={list} />
        )}
        <button
          type="button"
          aria-label={x("পছন্দ", "Favourite")}
          onClick={() => setFav((v) => !v)}
          className="absolute top-2 right-2 w-8 h-8 rounded-full bg-surface/90 border border-line grid place-items-center text-ink cursor-pointer"
        >
          <Icon n="Heart" s={16} c={fav ? "fill-bad text-bad" : ""} />
        </button>
        {status && (
          <span className="absolute top-2 left-2">
            <Status k={status} />
          </span>
        )}
      </div>
      <div className="p-3 flex flex-col gap-1.5 min-w-0 flex-1">
        {href ? (
          <Link href={href} className="hover:text-accent transition-colors">
            {title}
          </Link>
        ) : (
          title
        )}
        <div className="text-[13px] text-muted truncate">{d.a}</div>
        <div className="flex gap-1.5 flex-wrap">
          <Chip kind="category">{bi(d.cat)}</Chip>
          <Cond k={d.c} />
        </div>
        <Price p={d.p} o={d.o} />
        <div className="flex items-center justify-between text-[12px] text-muted mt-auto pt-1.5 border-t border-dashed border-line">
          <span className="inline-flex items-center gap-1">
            <Icon n="MapPin" s={13} />
            {bi(d.area)}
          </span>
          <span>{bi(d.ago)}</span>
        </div>
      </div>
    </article>
  );
}

/* ---------- Deal ---------- */
export function Stepper({ step = 2 }: { step?: number }) {
  const x = useT2();
  const s = [
    x("প্রস্তাব", "Proposal"),
    x("গৃহীত", "Accepted"),
    x("রিজার্ভড", "Reserved"),
    x("সাক্ষাৎ", "Meetup"),
    x("সম্পন্ন", "Done"),
  ];
  return (
    <ol className="flex items-start">
      {s.map((label, i) => (
        <li
          key={label}
          className="flex-1 flex flex-col items-center relative text-center"
        >
          {i > 0 && (
            <span
              className={cx(
                "absolute top-3 right-1/2 w-full h-px",
                i <= step ? "bg-accent" : "bg-line",
              )}
            />
          )}
          <span
            className={cx(
              "relative z-10 w-6 h-6 rounded-full grid place-items-center text-[12px] border",
              i < step
                ? "bg-accent text-accent-c border-accent"
                : i === step
                  ? "bg-surface border-accent text-accent border-2"
                  : "bg-surface border-line text-muted",
            )}
          >
            {i < step ? <Icon n="Check" s={13} /> : <P v={i + 1} />}
          </span>
          <span
            className={cx(
              "text-[12px] mt-1",
              i <= step ? "text-ink font-medium" : "text-muted",
            )}
          >
            {label}
          </span>
        </li>
      ))}
    </ol>
  );
}

export const Countdown = ({
  h = 47,
  m = 12,
  warn,
}: {
  h?: number;
  m?: number;
  warn?: boolean;
}) => (
  <div
    className={cx(
      "inline-flex items-center gap-2 px-3 h-9 rounded-lg border text-[14px] font-semibold",
      warn ? "bg-warn-s text-warn border-warn" : "bg-surface2 border-line",
    )}
  >
    <Icon n="Timer" s={16} />
    <span className="tabular-nums">
      <P v={h} />:<P v={String(m).padStart(2, "0")} />{" "}
      <Tx bn="ঘণ্টা বাকি" en="h left" />
    </span>
    <span className="text-[12px] text-muted font-normal">
      / <P v={72} />h
    </span>
  </div>
);

export function Banner({
  t = "warn",
  icon,
  title,
  children,
}: {
  t?: "warn" | "bad" | "info" | "ok";
  icon?: string;
  title?: string;
  children?: ReactNode;
}) {
  const m = {
    warn: ["bg-warn-s border-warn/40 text-ink", "TriangleAlert", "text-warn"],
    bad: ["bg-bad-s border-bad/40 text-ink", "OctagonAlert", "text-bad"],
    info: ["bg-info-s border-info/40 text-ink", "Info", "text-info"],
    ok: ["bg-accent-s border-accent/30 text-ink", "CircleCheck", "text-accent"],
  }[t];
  return (
    <div
      className={cx(
        "flex gap-3 p-3 rounded-lg border text-[14px]",
        m[0],
      )}
      role="alert"
    >
      <Icon n={icon || m[1]} c={cx("shrink-0 mt-0.5", m[2])} />
      <div>
        {title && <div className="font-semibold">{title}</div>}
        <div className="leading-snug">{children}</div>
      </div>
    </div>
  );
}

export const Toast = ({
  children,
  t = "ok",
}: {
  children: ReactNode;
  t?: "ok" | "bad";
}) => (
  <div className="flex items-center gap-2 px-4 h-11 rounded-lg bg-ink text-bg shadow-lg text-[14px] w-fit">
    <Icon n={t === "ok" ? "CircleCheck" : "CircleAlert"} s={18} />
    {children}
  </div>
);

export const Modal = ({
  title,
  children,
  foot,
  w = "max-w-md",
}: {
  title: string;
  children: ReactNode;
  foot?: ReactNode;
  w?: string;
}) => (
  <div
    className={cx(
      "w-full bg-surface border border-line rounded-xl shadow-xl",
      w,
    )}
  >
    <div className="flex items-center justify-between px-5 h-14 border-b border-line">
      <h3 className="font-serif font-bold text-[17px]">{title}</h3>
      <Icon n="X" c="text-muted" />
    </div>
    <div className="p-5 grid gap-4">{children}</div>
    {foot && (
      <div className="flex justify-end gap-2 px-5 py-3 border-t border-line">
        {foot}
      </div>
    )}
  </div>
);

export const Sheet = ({
  title,
  children,
  foot,
}: {
  title: string;
  children: ReactNode;
  foot?: ReactNode;
}) => (
  <div className="w-full bg-surface border border-line rounded-t-2xl shadow-xl">
    <div className="w-10 h-1 rounded-full bg-line mx-auto mt-2" />
    <div className="flex items-center justify-between px-4 h-12">
      <h3 className="font-serif font-bold text-[17px]">{title}</h3>
      <Icon n="X" c="text-muted" />
    </div>
    <div className="px-4 pb-4 grid gap-3">{children}</div>
    {foot && <div className="px-4 py-3 border-t border-line">{foot}</div>}
  </div>
);

export function Uploader({ filled = 2 }: { filled?: number }) {
  const x = useT2();
  return (
    <div className="grid grid-cols-4 gap-2">
      {[0, 1, 2, 3].map((i) => (
        <div
          key={i}
          className={cx(
            "aspect-square rounded-lg overflow-hidden relative border",
            i < filled
              ? "border-line"
              : "border-dashed border-muted grid place-items-center text-muted",
          )}
        >
          {i < filled ? (
            <>
              <Book
                title={[x("পদার্থবিজ্ঞান", "Physics"), x("পেছন", "Back"), ""][i] || ""}
                i={i}
                small
              />
              {i === 0 && (
                <span className="absolute bottom-0 inset-x-0 text-[10px] bg-accent text-accent-c text-center">
                  {x("কভার", "Cover")}
                </span>
              )}
            </>
          ) : (
            <div className="text-center">
              <Icon n="ImagePlus" />
              {i === filled && (
                <div className="text-[10px]">{x("যোগ করুন", "Add")}</div>
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

export function DataTable({
  cols,
  rows,
}: {
  cols: string[];
  rows: ReactNode[][];
}) {
  return (
    <div className="border border-line rounded-lg overflow-x-auto bg-surface">
      <table className="w-full text-[14px]">
        <thead>
          <tr className="bg-surface2 text-left text-[12px] uppercase tracking-wide text-muted">
            {cols.map((c) => (
              <th key={c} className="px-3 h-10 font-semibold whitespace-nowrap">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-t border-line hover:bg-surface2/60">
              {r.map((c, j) => (
                <td key={j} className="px-3 h-12 whitespace-nowrap">
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export const Empty = ({
  icon = "BookOpen",
  title,
  text,
  action,
}: {
  icon?: string;
  title: string;
  text: string;
  action?: ReactNode;
}) => (
  <div className="border border-dashed border-line rounded-lg p-8 text-center grid gap-2 justify-items-center bg-surface">
    <span className="w-12 h-12 rounded-full bg-surface2 grid place-items-center text-muted">
      <Icon n={icon} s={24} />
    </span>
    <div className="font-serif font-bold text-[17px]">{title}</div>
    <p className="text-[14px] text-muted max-w-xs">{text}</p>
    {action}
  </div>
);

export const Skeleton = ({ card }: { card?: boolean }) =>
  card ? (
    <div className="bg-surface border border-line rounded-lg overflow-hidden animate-pulse">
      <div className="aspect-[4/3] bg-surface2" />
      <div className="p-3 grid gap-2">
        <div className="h-4 bg-surface2 rounded w-4/5" />
        <div className="h-3 bg-surface2 rounded w-1/2" />
        <div className="h-5 bg-surface2 rounded w-1/3" />
      </div>
    </div>
  ) : (
    <div className="grid gap-2 animate-pulse">
      <div className="h-4 bg-surface2 rounded" />
      <div className="h-4 bg-surface2 rounded w-3/4" />
    </div>
  );

export const Pagination = ({
  page = 2,
  total = 6,
}: {
  page?: number;
  total?: number;
}) => {
  const [current, setCurrent] = useState(page);
  return (
    <nav className="flex items-center gap-1">
      <IconBtn
        n="ChevronLeft"
        label="prev"
        st={current === 1 ? "disabled" : "default"}
      />
      {Array.from({ length: total }, (_, i) => i + 1).map((p) => (
        <button
          type="button"
          key={p}
          onClick={() => setCurrent(p)}
          className={cx(
            "w-9 h-9 rounded-[6px] text-[14px] cursor-pointer",
            p === current ? "bg-accent text-accent-c" : "hover:bg-surface2",
          )}
        >
          <P v={p} />
        </button>
      ))}
      <IconBtn
        n="ChevronRight"
        label="next"
        st={current === total ? "disabled" : "default"}
      />
    </nav>
  );
};

export const KPI = ({
  label,
  v,
  d,
  icon,
  warn,
}: {
  label: string;
  v: string | number;
  d?: string;
  icon: string;
  warn?: boolean;
}) => (
  <div className="bg-surface border border-line rounded-lg p-4">
    <div className="flex items-center justify-between text-muted text-[13px]">
      {label}
      <Icon n={icon} s={16} />
    </div>
    <div
      className={cx(
        "font-serif font-bold text-[26px] mt-1",
        warn && "text-warn",
      )}
    >
      <P v={v} />
    </div>
    {d && <div className="text-[12px] text-muted">{d}</div>}
  </div>
);

export function BarChart({ data }: { data: number[] }) {
  const mx = Math.max(...data);
  return (
    <div className="flex items-end gap-3 h-36 border-b border-line">
      {data.map((d, i) => (
        <div
          key={i}
          className="flex-1 flex flex-col items-center justify-end h-full gap-1"
        >
          <span className="text-[11px] text-muted">
            <P v={d} />
          </span>
          <div
            className="w-full bg-accent rounded-t-[4px]"
            style={{
              height: `${(d / mx) * 100}%`,
              opacity: i === data.length - 1 ? 1 : 0.6,
            }}
          />
        </div>
      ))}
    </div>
  );
}

export const BarLabels = ({ labels }: { labels: string[] }) => (
  <div className="flex gap-3 text-[11px] text-muted">
    {labels.map((l) => (
      <span key={l} className="flex-1 text-center">
        {l}
      </span>
    ))}
  </div>
);

export const Avatar = ({ n, s = 36 }: { n: string; s?: number }) => (
  <span
    style={{ width: s, height: s }}
    className="rounded-full bg-accent-s text-accent grid place-items-center font-semibold shrink-0 text-[14px]"
  >
    {n[0]}
  </span>
);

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
              <span className="text-[11px] bg-bad text-white rounded-full px-1.5 min-w-5 text-center">
                <P v={b} />
              </span>
            )}
          </button>
        ))}
      </nav>
    </aside>
  );
}

export const Frame = ({
  w,
  h,
  children,
  label,
}: {
  w: number;
  h: number;
  children: ReactNode;
  label?: string;
}) => (
  <figure className="shrink-0">
    <figcaption className="text-[12px] text-muted mb-1.5 font-mono">
      {label} · {w}×{h}
    </figcaption>
    <div
      style={{ width: w, height: h }}
      className="bg-bg text-ink border border-line rounded-lg overflow-hidden flex flex-col relative"
    >
      {children}
    </div>
  </figure>
);

export const Sec = ({
  id,
  title,
  sub,
  children,
  tag,
}: {
  id?: string;
  title: string;
  sub?: string;
  children: ReactNode;
  tag?: string;
}) => (
  <section id={id} className="mb-12">
    <div className="flex items-baseline gap-3 border-b border-ink/80 pb-2 mb-5">
      <h2 className="font-serif font-bold text-[24px]">{title}</h2>
      {sub && <span className="text-muted text-[14px]">{sub}</span>}
      {tag && (
        <span className="ml-auto">
          <Badge t="warn" icon="EyeOff">
            {tag}
          </Badge>
        </span>
      )}
    </div>
    {children}
  </section>
);