// Profile section for the tutor module: hidden entirely when
// the tutors flag is OFF.
"use client";

import Link from "next/link";
import { useT2 } from "@/lib/i18n";
import { isModuleOn, useModules } from "@/lib/modules-client";
import { Icon } from "@/components/ui";

export default function TutorProfileCard() {
  const x = useT2();
  const modules = useModules();
  if (!isModuleOn(modules, "tutors")) return null;
  const links = [
    {
      href: "/profile/tutor",
      icon: "GraduationCap",
      label: x("আমার টিউটর প্রোফাইল", "My tutor profile"),
      sub: x("টিউটর হিসেবে যোগ দিন বা প্রোফাইল সামলান", "Become a tutor or manage your profile"),
    },
    {
      href: "/profile/guardian",
      icon: "Users",
      label: x("আমার টিউটর চাওয়া পোস্ট", "My tutor-wanted posts"),
      sub: x("টিউটর চেয়ে পোস্ট করুন, আবেদন দেখুন", "Post for a tutor and see applications"),
    },
    {
      href: "/tutors",
      icon: "Search",
      label: x("টিউটর খুঁজুন", "Find a tutor"),
      sub: x("বিষয়, ক্লাস আর এলাকা অনুযায়ী", "By subject, class and area"),
    },
  ];
  return (
    <section
      className="bg-surface border border-line rounded-lg p-4 grid gap-1 min-w-0"
      aria-labelledby="profile-tutors"
    >
      <h2 id="profile-tutors" className="font-bold mb-1">
        {x("টিউটর", "Tutors")}
      </h2>
      {links.map((l) => (
        <Link
          key={l.href}
          href={l.href}
          className="min-h-11 px-2 py-2 rounded-[6px] flex items-center gap-3 hover:bg-surface2"
        >
          <Icon n={l.icon} s={20} c="text-accent" />
          <span className="flex-1 grid">
            <span className="text-[15px] font-medium">{l.label}</span>
            <span className="text-[13px] text-muted">{l.sub}</span>
          </span>
          <Icon n="ChevronRight" s={16} c="text-muted" />
        </Link>
      ))}
    </section>
  );
}
