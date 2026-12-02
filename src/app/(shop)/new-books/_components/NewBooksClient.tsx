"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/ui";
import SiteFooter from "@/components/site/SiteFooter";
import NewBooksHero from "./NewBooksHero";
import PlannedSections from "./PlannedSections";
import SampleCatalogue from "./SampleCatalogue";
import NotifyInterest from "./NotifyInterest";

export default function NewBooksClient() {
  const [contact, setContact] = useState("");
  const [sections, setSections] = useState<string[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  const toggle = (key: string) =>
    setSections((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
    );

  return (
    <div>
      <NewBooksHero />

      <PlannedSections sections={sections} onToggle={toggle} />

      <SampleCatalogue />

      <NotifyInterest
        sections={sections}
        contact={contact}
        onContactChange={setContact}
        onNotify={setToast}
      />

      <SiteFooter />

      {toast && (
        <div className="fixed bottom-20 md:bottom-6 inset-x-0 z-50 flex justify-center pointer-events-none">
          <div className="flex items-center gap-2 px-4 h-11 rounded-lg bg-ink text-bg shadow-lg text-[14px]">
            <Icon n="CircleCheck" s={18} />
            {toast}
          </div>
        </div>
      )}
    </div>
  );
}
