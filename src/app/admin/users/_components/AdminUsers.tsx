"use client";

import { useEffect, useState } from "react";
import { useT2, useLang, num } from "@/lib/i18n";
import { Avatar, Badge, Btn, Chip, Icon, Pagination, Verif } from "@/components/ui";
import { AdminTitle, Card } from "@/app/admin/_components/AdminUI";
import PhoneVerificationToggle from "./PhoneVerificationToggle";

interface Row {
  id: string;
  name: [string, string];
  area: [string, string];
  level: 0 | 1 | 2;
  deals: number;
  role: [string, string];
  suspended: boolean;
}

const USERS: Row[] = [
  { id: "u1", name: ["রাফি", "Rafi"], area: ["বাউ ক্যাম্পাস", "BAU Campus"], level: 1, deals: 7, role: ["ব্যবহারকারী", "User"], suspended: false },
  { id: "u2", name: ["তানজিলা", "Tanzila"], area: ["কাচিঝুলি", "Kachijhuli"], level: 2, deals: 12, role: ["মডারেটর", "Moderator"], suspended: false },
  { id: "u3", name: ["সাকিব", "Sakib"], area: ["গাঙ্গিনারপাড়", "Ganginarpar"], level: 0, deals: 0, role: ["ব্যবহারকারী", "User"], suspended: true },
  { id: "u4", name: ["মিম", "Mim"], area: ["মাসকান্দা", "Maskanda"], level: 1, deals: 2, role: ["ব্যবহারকারী", "User"], suspended: false },
  { id: "u5", name: ["মাহবুব", "Mahbub"], area: ["টাউন হল", "Town Hall"], level: 1, deals: 6, role: ["ব্যবহারকারী", "User"], suspended: false },
];

const FILTERS: [string, [string, string]][] = [
  ["all", ["সব", "All"]],
  ["l0", ["স্তর ০", "L0"]],
  ["l1", ["স্তর ১", "L1"]],
  ["l2", ["স্তর ২", "L2"]],
  ["suspended", ["বন্ধ", "Suspended"]],
];

export default function AdminUsers() {
  const x = useT2();
  const lang = useLang();
  const [items, setItems] = useState(USERS);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [toast, setToast] = useState<string | null>(null);
  const PER_PAGE = 10;

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2200);
    return () => clearTimeout(t);
  }, [toast]);

  const visible = items.filter((u) => {
    const name = `${u.name[0]} ${u.name[1]}`.toLowerCase();
    if (q && !name.includes(q.toLowerCase())) return false;
    if (filter === "all") return true;
    if (filter === "suspended") return u.suspended;
    return !u.suspended && u.level === Number(filter[1]);
  });
  const totalPages = Math.max(1, Math.ceil(visible.length / PER_PAGE));
  const current = Math.min(page, totalPages);
  const pageItems = visible.slice((current - 1) * PER_PAGE, current * PER_PAGE);

  const toggle = (id: string) => {
    setItems((prev) =>
      prev.map((u) => (u.id === id ? { ...u, suspended: !u.suspended } : u)),
    );
    const u = items.find((i) => i.id === id);
    setToast(
      u?.suspended
        ? x("পুনরুদ্ধার করা হয়েছে", "Restored")
        : x("বন্ধ করা হয়েছে", "Suspended"),
    );
  };

  return (
    <div>
      <AdminTitle
        title={x("ব্যবহারকারী ব্যবস্থাপনা", "User Management")}
        sub={x("বিশ্বস্ততা, ভূমিকা ও অ্যাকাউন্ট নিয়ন্ত্রণ", "Trust, roles and account controls")}
        actions={
          <div className="flex items-center gap-2 h-11 px-3 rounded-lg bg-surface border border-line w-full sm:w-72">
            <Icon n="Search" s={18} c="text-muted" />
            <input
              value={q}
              onChange={(e) => { setQ(e.target.value); setPage(1); }}
              placeholder={x("নাম খুঁজুন", "Search name")}
              className="flex-1 bg-transparent outline-none min-w-0 text-[14px] placeholder:text-muted"
            />
          </div>
        }
      />

      <PhoneVerificationToggle />

      <div className="flex gap-2 flex-wrap mb-4">
        {FILTERS.map(([k, label]) => (
          <Chip key={k} on={filter === k} onClick={() => { setFilter(k); setPage(1); }}>
            {x(label[0], label[1])}
          </Chip>
        ))}
      </div>

      <div className="grid gap-3">
        {pageItems.map((u) => (
          <Card key={u.id} className="flex items-center gap-3 flex-wrap">
            <Avatar n={x(u.name[0], u.name[1])} s={40} />
            <div className="min-w-0 flex-1">
              <div className="font-semibold flex items-center gap-2 flex-wrap">
                {x(u.name[0], u.name[1])}
                {u.suspended && (
                  <Badge t="bad">{x("বন্ধ", "Suspended")}</Badge>
                )}
              </div>
              <div className="text-[12px] text-muted">
                {x(u.area[0], u.area[1])} · {x(u.role[0], u.role[1])} ·{" "}
                {lang === "bn" ? num(u.deals, "bn") : u.deals}{" "}
                {x("লেনদেন", "deals")}
              </div>
            </div>
            <Verif lv={u.level} />
            {u.suspended ? (
              <Btn size="sm" v="secondary" onClick={() => toggle(u.id)}>
                {x("পুনরুদ্ধার", "Restore")}
              </Btn>
            ) : (
              <Btn size="sm" v="danger" onClick={() => toggle(u.id)}>
                {x("বন্ধ করুন", "Suspend")}
              </Btn>
            )}
          </Card>
        ))}
        {pageItems.length === 0 && (
          <Card className="text-center py-10 text-muted">
            {x("কোনো ব্যবহারকারী পাওয়া যায়নি", "No users found")}
          </Card>
        )}
      </div>

      <div className="mt-4">
        <Pagination
          page={current}
          totalPages={totalPages}
          total={visible.length}
          perPage={PER_PAGE}
          onChange={setPage}
        />
      </div>

      {toast && (
        <div className="fixed bottom-4 inset-x-0 z-50 flex justify-center pointer-events-none">
          <div className="flex items-center gap-2 px-4 h-11 rounded-lg bg-ink text-bg shadow-lg text-[14px]">
            <Icon n="CircleCheck" s={18} />
            {toast}
          </div>
        </div>
      )}
    </div>
  );
}