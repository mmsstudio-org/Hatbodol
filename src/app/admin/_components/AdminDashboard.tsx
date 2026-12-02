"use client";

import Link from "next/link";
import { useT2, useLang } from "@/lib/i18n";
import {
  BarChart,
  BarLabels,
  Icon,
  KPI,
  P,
  Segmented,
} from "@/components/ui";
import { AdminTitle, Card } from "@/app/admin/_components/AdminUI";

export default function AdminDashboard() {
  const x = useT2();
  const lang = useLang();
  const days =
    lang === "bn"
      ? ["শনি", "রবি", "সোম", "মঙ্গল", "বুধ", "বৃহ", "শুক্র"]
      : ["Sat", "Sun", "Mon", "Tue", "Wed", "Thu", "Fri"];

  const topAreas: [string, number][] = [
    [x("কাচিঝুলি", "Kachijhuli"), 82],
    [x("বাউ ক্যাম্পাস", "BAU Campus"), 64],
    [x("গাঙ্গিনারপাড়", "Ganginarpar"), 41],
    [x("মাসকান্দা", "Maskanda"), 30],
    [x("টাউন হল", "Town Hall"), 22],
  ];

  const activity: [string, string, string][] = [
    [x("রাফি", "Rafi"), x("পোস্ট করেছে: HSC পদার্থবিজ্ঞান ১ম পত্র", "posted: HSC Physics 1st Paper"), x("২ মিনিট", "2 min")],
    [x("মিম", "Mim"), x("প্রস্তাব পাঠিয়েছে", "sent a proposal"), x("১২ মিনিট", "12 min")],
    [x("প্রশাসক", "Admin"), x("অনুদান 9H4K2LMQ1A যাচাই করেছে", "verified donation 9H4K2LMQ1A"), x("১ ঘণ্টা", "1 hour")],
    [x("সাকিব", "Sakib"), x("বিজ্ঞাপন রিপোর্ট হয়েছে (২ বার)", "listing reported (2 times)"), x("২ ঘণ্টা", "2 hours")],
  ];

  return (
    <div>
      <AdminTitle
        title={x("ড্যাশবোর্ড", "Dashboard")}
        sub={x("সাপ্তাহিক কার্যক্রমের সারসংক্ষেপ", "A summary of this week's activity")}
        actions={<Segmented items={[x("৭ দিন", "7d"), x("৩০ দিন", "30d")]} />}
      />

      <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-7 gap-3">
        <KPI label={x("ব্যবহারকারী", "Users")} v={1284} icon="Users" />
        <KPI label={x("সক্রিয় বিজ্ঞাপন", "Active")} v={248} icon="BookOpen" />
        <KPI label={x("প্রস্তাব (সপ্তাহ)", "Proposals")} v={312} icon="Handshake" />
        <KPI label={x("নিশ্চিত বিক্রি", "Sales")} v={96} icon="BadgeCheck" />
        <KPI label={x("পর্যালোচনা", "Reviews")} v={4} icon="Hourglass" warn />
        <KPI label={x("রিপোর্ট", "Reports")} v={2} icon="Flag" warn />
        <KPI label={x("অনুদান", "Donations")} v={3} icon="HandCoins" />
      </div>

      <div className="grid lg:grid-cols-[2fr_1fr] gap-4 mt-4">
        <Card>
          <div className="font-semibold mb-3">
            {x("সাপ্তাহিক নিশ্চিত বিক্রি", "Weekly confirmed sales")}
          </div>
          <BarChart data={[8, 12, 9, 15, 11, 19, 22]} />
          <BarLabels labels={days} />
        </Card>
        <Card>
          <div className="font-semibold mb-3">{x("শীর্ষ এলাকা", "Top areas")}</div>
          {topAreas.map(([a, n]) => (
            <div key={a} className="mb-2.5">
              <div className="flex justify-between text-[13px]">
                <span>{a}</span>
                <span>
                  <P v={n} />
                </span>
              </div>
              <div className="h-1.5 bg-line rounded-full">
                <div
                  className="h-full bg-accent rounded-full"
                  style={{ width: `${n}%` }}
                />
              </div>
            </div>
          ))}
        </Card>
      </div>

      <Card className="mt-4">
        <div className="font-semibold mb-2">
          {x("সাম্প্রতিক কার্যক্রম", "Recent activity")}
        </div>
        {activity.map(([u, a, t]) => (
          <div
            key={a}
            className="flex gap-3 py-2.5 border-t border-dashed border-line text-[14px] items-start"
          >
            <b className="w-16 shrink-0 truncate">{u}</b>
            <span className="flex-1">{a}</span>
            <span className="text-muted shrink-0 text-[12px]">
              {t} {x("আগে", "ago")}
            </span>
          </div>
        ))}
      </Card>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-4">
        {[
          { href: "/admin/review", icon: "ClipboardCheck", label: x("পর্যালোচনা প্যানেল", "Review Panel") },
          { href: "/admin/reports", icon: "Flag", label: x("রিপোর্ট প্যানেল", "Report Panel") },
          { href: "/admin/donations", icon: "HandCoins", label: x("অনুদান যাচাই", "Donation Verification") },
          { href: "/admin/new-books", icon: "BookPlus", label: x("নতুন বই (প্রস্তুতি)", "New Books (prep)") },
        ].map((s) => (
          <Link
            key={s.href}
            href={s.href}
            className="bg-surface border border-line rounded-lg p-4 flex items-center gap-3 hover:bg-surface2"
          >
            <span className="w-10 h-10 rounded-lg bg-surface2 grid place-items-center text-accent">
              <Icon n={s.icon} />
            </span>
            <span className="flex-1 font-medium">{s.label}</span>
            <Icon n="ArrowRight" s={16} c="text-muted" />
          </Link>
        ))}
      </div>
    </div>
  );
}