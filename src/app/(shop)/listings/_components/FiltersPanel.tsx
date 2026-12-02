"use client";

import { useT2, useLang, type Bi } from "@/lib/i18n";
import { AREAS } from "@/lib/data";
import { Chip, Switch } from "@/components/ui";
import { COND_LABEL, numBn, type Cond } from "./shared";

export default function FiltersPanel({
  conditions,
  toggleCondition,
  maxPrice,
  setMaxPrice,
  area,
  setArea,
  nearby,
  setNearby,
  onClear,
}: {
  conditions: Cond[];
  toggleCondition: (c: Cond) => void;
  maxPrice: number;
  setMaxPrice: (n: number) => void;
  area: string;
  setArea: (a: string) => void;
  nearby: boolean;
  setNearby: (b: boolean) => void;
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
        <input
          type="range"
          min={100}
          max={1200}
          step={50}
          value={maxPrice}
          onChange={(e) => setMaxPrice(Number(e.target.value))}
          className="w-full accent-[var(--accent)]"
        />
      </div>

      <div>
        <div className="text-[13px] font-medium mb-2">{x("এলাকা", "Area")}</div>
        <div className="flex gap-1.5 flex-wrap">
          <Chip on={area === "all"} onClick={() => setArea("all")}>
            {x("সব এলাকা", "All areas")}
          </Chip>
          {AREAS.map((a) => (
            <Chip
              key={a[1]}
              on={area === a[1]}
              onClick={() => setArea(a[1])}
            >
              {bi(a)}
            </Chip>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between">
        <div>
          <div className="text-[14px] font-medium">
            {x("কাছাকাছি এলাকা", "Nearby areas")}
          </div>
          <div className="text-[12px] text-muted">
            {x("গাঙ্গিনারপাড়, চরপাড়া", "Ganginarpar, Charpara")}
          </div>
        </div>
        <Switch on={nearby} onChange={setNearby} />
      </div>
    </div>
  );
}
