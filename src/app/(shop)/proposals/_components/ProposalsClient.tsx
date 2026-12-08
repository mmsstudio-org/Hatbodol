"use client";

import { useEffect, useState } from "react";
import { useT2 } from "@/lib/i18n";
import { PROPOSALS, type Proposal } from "@/lib/data";
import { Icon, Pagination, Tabs } from "@/components/ui";
import ProposalRow from "./ProposalRow";

const TAB_STATUS: Proposal["status"][] = [
  "pending",
  "accepted",
  "reserved",
  "past",
];

export default function ProposalsClient() {
  const x = useT2();
  const [tab, setTab] = useState(0);
  const [items, setItems] = useState<Proposal[]>(PROPOSALS);
  const [page, setPage] = useState(1);
  const [toast, setToast] = useState<string | null>(null);
  const PER_PAGE = 10;

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2400);
    return () => clearTimeout(t);
  }, [toast]);

  const status = TAB_STATUS[tab];
  const list = items.filter((p) => p.status === status);
  const totalPages = Math.max(1, Math.ceil(list.length / PER_PAGE));
  const current = Math.min(page, totalPages);
  const pageItems = list.slice((current - 1) * PER_PAGE, current * PER_PAGE);
  const count = (s: Proposal["status"]) =>
    items.filter((p) => p.status === s).length;

  const act = (id: string, next: Proposal["status"], msg: string) => {
    setItems((prev) =>
      prev.map((p) => (p.id === id ? { ...p, status: next } : p)),
    );
    setToast(msg);
  };

  return (
    <div className="container py-4 md:py-6">
      <div>
      <h1 className="font-serif font-bold text-[24px] md:text-[28px] mb-3">
        {x("প্রস্তাব", "Proposals")}
      </h1>
      <Tabs
        items={[
          x("অপেক্ষমাণ", "Pending"),
          x("গৃহীত", "Accepted"),
          x("আমার জন্য রিজার্ভড", "Reserved for me"),
          x("পূর্ববর্তী", "Past"),
        ]}
        active={tab}
        onChange={(i) => { setTab(i); setPage(1); }}
        counts={[
          count("pending"),
          count("accepted"),
          count("reserved"),
          count("past"),
        ]}
      />

      <div className="mt-4 grid gap-4">
        {list.length === 0 ? (
          <div className="border border-dashed border-line rounded-lg p-10 text-center grid gap-2 justify-items-center bg-surface">
            <span className="w-12 h-12 rounded-full bg-surface2 grid place-items-center text-muted">
              <Icon n="Handshake" s={24} />
            </span>
            <div className="font-serif font-bold text-[17px]">
              {x("এখানে কিছু নেই", "Nothing here")}
            </div>
            <p className="text-[14px] text-muted max-w-sm">
              {x(
                "এই তালিকায় এখন কোনো প্রস্তাব নেই।",
                "There are no proposals in this list yet.",
              )}
            </p>
          </div>
        ) : (
          pageItems.map((p) => (
            <ProposalRow
              key={p.id}
              p={p}
              onAct={act}
            />
          ))
        )}
      </div>

      <div className="mt-4">
        <Pagination
          page={current}
          totalPages={totalPages}
          total={list.length}
          perPage={PER_PAGE}
          onChange={setPage}
        />
      </div>

      {toast && (
        <div className="fixed bottom-20 md:bottom-6 inset-x-0 z-50 flex justify-center pointer-events-none">
          <div className="flex items-center gap-2 px-4 h-11 rounded-lg bg-ink text-bg shadow-lg text-[14px]">
            <Icon n="CircleCheck" s={18} />
            {toast}
          </div>
        </div>
      )}
      </div>
    </div>
  );
}
