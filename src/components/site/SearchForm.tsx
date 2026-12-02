"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useT2 } from "@/lib/i18n";
import { Icon } from "@/components/ui";

export default function SearchForm({ className = "" }: { className?: string }) {
  const x = useT2();
  const router = useRouter();
  const [q, setQ] = useState("");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        router.push(
          q.trim() ? `/listings?q=${encodeURIComponent(q.trim())}` : "/listings",
        );
      }}
      className={`flex items-center gap-2 h-11 px-3 rounded-lg bg-surface border border-line focus-within:border-accent ${className}`}
    >
      <Icon n="Search" s={18} c="text-muted" />
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={x("বই, লেখক বা আইএসবিএন খুঁজুন", "Search books, authors")}
        className="flex-1 bg-transparent outline-none min-w-0 text-[15px] placeholder:text-muted"
      />
      {q && (
        <button
          type="button"
          aria-label={x("মুছুন", "Clear")}
          onClick={() => setQ("")}
          className="text-muted cursor-pointer"
        >
          <Icon n="X" s={16} />
        </button>
      )}
    </form>
  );
}
