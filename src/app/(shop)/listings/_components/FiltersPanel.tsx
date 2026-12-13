// HatBodol — feed filters. Areas come from the database
// (effectively-enabled AREA nodes), never from a static list.

"use client";

import { useT2, useLang, type Bi } from "@/lib/i18n";
import { Chip, SkeletonChips } from "@/components/ui";
import { COND_LABEL, numBn, type Cond } from "./shared";

export interface AreaOpt {
  id: string;
  slug: string;
  nameBn: string;
  nameEn: string;
}

export default function FiltersPanel({
  conditions,
  toggleCondition,
  maxPrice,
  setMaxPrice,
  area,
  setArea,
  areas,
  areasLoading = false,
  onClear,
}: {
  conditions: Cond[];
  toggleCondition: (c: Cond) => void;
  maxPrice: number;
  setMaxPrice: (n: number) => void;
  area: string;
  setArea: (a: string) => void;
  areas: AreaOpt[];
  areasLoading?: boolean;
  onClear: () => void;
}) {
  const x = useT2();
  const l = useLang();
  const bi = (b: Bi) => x(b[0], b[1]);
  return (
    <div className="grid gap-6">
      <div className="flex items-center justify-between">
        <div className="font-semibold">{x("ফিল্টার", "Filters")}</div>
        <button
          type="button"
          onClick={onClear}
          className="text-[13px] text-accent cursor-pointer"
        >
          {x("সব মুছুন", "Clear all")}
        </button>
      </div>

      <div>
        <div className="text-[13px] font-medium mb-2">
          {x("অবস্থা", "Condition")}
        </div>
        <div className="flex gap-1.5 flex-wrap">
          {(Object.keys(COND_LABEL) as Cond[]).map((c) => (
            <Chip
              key={c}
              on={conditions.includes(c)}
              onClick={() => toggleCondition(c)}
            >
              {bi(COND_LABEL[c])}
            </Chip>
          ))}
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between text-[13px] font-medium mb-2">
          <span>{x("সর্বোচ্চ দাম", "Max price")}</span>
          <span className="font-serif font-bold text-[15px]">
            ৳{l === "bn" ? numBn(maxPrice) : maxPrice}
          </span>
        </div>
        <div className="px-2">
          <input
            type="range"
            min={100}
            max={1200}
            step={50}
            value={maxPrice}
            onChange={(e) => setMaxPrice(Number(e.target.value))}
            aria-label={x("সর্বোচ্চ দাম", "Max price")}
            className="block w-full accent-[var(--accent)]"
          />
          <div className="flex justify-between text-[12px] text-muted mt-1">
            <span>৳{l === "bn" ? numBn(100) : 100}</span>
            <span>৳{l === "bn" ? numBn(1200) : 1200}</span>
          </div>
        </div>
      </div>

      <div>
        <div className="text-[13px] font-medium mb-2">{x("এলাকা", "Area")}</div>
        <div className="flex gap-1.5 flex-wrap">
          <Chip on={area === "all"} onClick={() => setArea("all")}>
            {x("সব এলাকা", "All areas")}
          </Chip>
          {areasLoading && (
            <SkeletonChips
              count={3}
              label={x("এলাকা লোড হচ্ছে", "Loading areas")}
            />
          )}
          {areas.map((a) => (
            <Chip
              key={a.slug}
              on={area === a.slug}
              onClick={() => setArea(a.slug)}
            >
              {x(a.nameBn, a.nameEn)}
            </Chip>
          ))}
        </div>
      </div>
    </div>
  );
}
