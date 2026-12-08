"use client";

import { useState } from "react";
import { useLang, useT2, num } from "@/lib/i18n";
import { Field, NativeSelect } from "./form";

export function CascadeLocation({
  onAreaChange,
}: {
  /** Called with the selected area slug whenever the area changes. */
  onAreaChange?: (areaSlug: string) => void;
} = {}) {
  const x = useT2();
  const lang = useLang();
  const [division, setDivision] = useState("mymensingh");
  const [district, setDistrict] = useState("mymensingh");
  const [upazila, setUpazila] = useState("sadar");
  const [area, setArea] = useState("kachijhuli");

  const handleArea = (v: string) => {
    setArea(v);
    onAreaChange?.(v);
  };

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
    [`${num(4, lang)}. ${x("এলাকা", "Area")}`, area, areas, handleArea],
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
