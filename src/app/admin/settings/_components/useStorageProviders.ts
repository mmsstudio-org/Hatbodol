"use client";

// HatBadal — storage providers state and actions (load, save,
// test, real usage, delete/restore/purge with 2FA retry).
// Split out of StorageProvidersEditor.tsx; behaviour unchanged.

import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { num, useLang, useT2 } from "@/lib/i18n";
import { responseNeedsTotp } from "@/components/auth/TotpConfirmModal";
import {
  MAX_PROVIDERS,
  humanSize,
  type ProviderRow,
} from "./storage-shared";

export function useStorageProviders(
  onNeedTwoFactor: (retry: () => void) => void,
) {
  const x = useT2();
  const lang = useLang();
  const [providers, setProviders] = useState<ProviderRow[]>([]);
  // Last server-known list, for the unsaved-changes warning.
  const [savedProviders, setSavedProviders] = useState<ProviderRow[]>([]);
  const [trash, setTrash] = useState<ProviderRow[]>([]);
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [trashDays, setTrashDays] = useState(30);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showSecrets, setShowSecrets] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState<Record<string, string>>({});
  const [results, setResults] = useState<Record<string, string>>({});
  const [warn, setWarn] = useState<{
    kind: "delete" | "purge";
    provider: ProviderRow;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/settings/storage-providers")
      .then((res) => {
        if (!res.ok) throw new Error("load failed");
        return res.json();
      })
      .then(
        (d: {
          providers: ProviderRow[];
          trash: ProviderRow[];
          trashDays: number;
          isSuperAdmin: boolean;
        }) => {
          if (cancelled) return;
          setProviders(d.providers);
          setSavedProviders(d.providers);
          setTrash(d.trash);
          setSavedIds(new Set(d.providers.map((p) => p.id)));
          setTrashDays(d.trashDays);
          setIsSuperAdmin(d.isSuperAdmin);
          setLoading(false);
        },
      )
      .catch(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const setField = <K extends keyof ProviderRow>(
    id: string,
    field: K,
    value: ProviderRow[K],
  ) => {
    setProviders((list) =>
      list.map((p) => (p.id === id ? { ...p, [field]: value } : p)),
    );
  };

  // Exactly one provider is active for new uploads; picking one
  // in the dropdown turns the rest off. Local edit only, saved
  // with the Save storage providers button like every other
  // field here.
  const setActive = (id: string) => {
    setProviders((list) =>
      list.map((p) => ({ ...p, active: p.id === id })),
    );
  };

  const dirty =
    JSON.stringify(providers) !== JSON.stringify(savedProviders);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= providers.length) return;
    const next = [...providers];
    const tmp = next[i];
    next[i] = next[j];
    next[j] = tmp;
    setProviders(next);
  };

  const add = () => {
    if (providers.length >= MAX_PROVIDERS) return;
    setProviders((list) => [
      ...list,
      {
        id: crypto.randomUUID(),
        label: "",
        type: "r2",
        endpoint: "",
        region: "auto",
        bucket: "",
        accessKeyId: "",
        secretAccessKey: "",
        publicBaseUrl: "",
        capacityGb: 0,
        active: list.length === 0,
        deletedAt: null,
        fileCount: 0,
        usedBytes: 0,
      },
    ]);
  };

  const save = () => {
    setSaving(true);
    fetch("/api/admin/settings/storage-providers", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ providers }),
    })
      .then(async (res) => {
        if (await responseNeedsTotp(res)) {
          onNeedTwoFactor(() => save());
          return;
        }
        const d = (await res.json().catch(() => null)) as {
          error?: string;
        } | null;
        if (!res.ok) throw new Error(d?.error ?? "save failed");
        setSavedIds(new Set(providers.map((p) => p.id)));
        setSavedProviders(providers);
        toast.success(x("স্টোরেজ সংরক্ষিত", "Storage saved"));
      })
      .catch((e: unknown) =>
        toast.error(
          e instanceof Error
            ? e.message
            : x("সংরক্ষণ হয়নি। আবার চেষ্টা করুন।", "Save failed. Try again."),
        ),
      )
      .finally(() => setSaving(false));
  };

  const test = (p: ProviderRow) => {
    setBusy((b) => ({ ...b, [p.id]: "test" }));
    fetch("/api/admin/settings/storage-test", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ draft: p }),
    })
      .then(async (res) => {
        const d = (await res.json().catch(() => null)) as {
          ok?: boolean;
          message?: string;
        } | null;
        setResults((r) => ({
          ...r,
          [p.id]:
            d?.message ??
            (d?.ok
              ? x("সংযোগ ঠিক আছে", "Connection OK")
              : x("সংযোগ হয়নি", "Connection failed")),
        }));
      })
      .catch(() =>
        setResults((r) => ({
          ...r,
          [p.id]: x("পরীক্ষা হয়নি। আবার চেষ্টা করুন।", "Test failed. Try again."),
        })),
      )
      .finally(() =>
        setBusy((b) => {
          const next = { ...b };
          delete next[p.id];
          return next;
        }),
      );
  };

  const realUsage = (p: ProviderRow) => {
    setBusy((b) => ({ ...b, [p.id]: "usage" }));
    fetch("/api/admin/settings/storage-usage", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ providerId: p.id }),
    })
      .then(async (res) => {
        const d = (await res.json().catch(() => null)) as {
          ok?: boolean;
          objectCount?: number;
          totalBytes?: number;
          truncated?: boolean;
          error?: string;
        } | null;
        if (!res.ok || !d?.ok) {
          throw new Error(d?.error ?? "usage failed");
        }
        setResults((r) => ({
          ...r,
          [p.id]: x(
            `বাকেটে আসলে ${num(d.objectCount ?? 0, lang)}টি ফাইল, ${humanSize(d.totalBytes ?? 0, lang)}${d.truncated ? " (আংশিক হিসাব)" : ""}`,
            `Bucket really holds ${d.objectCount ?? 0} files, ${humanSize(d.totalBytes ?? 0, lang)}${d.truncated ? " (partial count)" : ""}`,
          ),
        }));
      })
      .catch((e: unknown) =>
        setResults((r) => ({
          ...r,
          [p.id]:
            e instanceof Error
              ? e.message
              : x("ব্যবহার দেখা যায়নি।", "Could not read usage."),
        })),
      )
      .finally(() =>
        setBusy((b) => {
          const next = { ...b };
          delete next[p.id];
          return next;
        }),
      );
  };

  /** Delete / restore / purge through the API, with the 2FA modal
   *  retry. Local state is updated in place so unsaved edits on
   *  other cards survive. */
  const providerAction = (
    action: "delete" | "restore" | "purge",
    p: ProviderRow,
  ) => {
    setBusy((b) => ({ ...b, [p.id]: action }));
    fetch(`/api/admin/settings/storage-providers/${action}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: p.id }),
    })
      .then(async (res) => {
        if (await responseNeedsTotp(res)) {
          onNeedTwoFactor(() => providerAction(action, p));
          return;
        }
        const d = (await res.json().catch(() => null)) as {
          error?: string;
        } | null;
        if (!res.ok) throw new Error(d?.error ?? "action failed");
        setWarn(null);
        if (action === "delete") {
          setProviders((list) => list.filter((q) => q.id !== p.id));
          setSavedProviders((list) => list.filter((q) => q.id !== p.id));
          setTrash((list) => [
            {
              ...p,
              active: false,
              deletedAt: new Date().toISOString(),
              daysLeft: trashDays,
            },
            ...list,
          ]);
          toast.success(
            x(
              "প্রোভাইডার ট্র্যাশে গেছে। ৩০ দিনের মধ্যে ফেরত আনা যাবে।",
              "Provider moved to trash. It can be restored within 30 days.",
            ),
          );
        } else if (action === "restore") {
          setTrash((list) => list.filter((q) => q.id !== p.id));
          setProviders((list) => [
            ...list,
            { ...p, active: false, deletedAt: null, daysLeft: undefined },
          ]);
          setSavedProviders((list) => [
            ...list,
            { ...p, active: false, deletedAt: null, daysLeft: undefined },
          ]);
          setSavedIds((ids) => new Set(ids).add(p.id));
          toast.success(x("প্রোভাইডার ফেরত এসেছে", "Provider restored"));
        } else {
          setTrash((list) => list.filter((q) => q.id !== p.id));
          toast.success(
            x("প্রোভাইডার স্থায়ীভাবে মুছে গেছে", "Provider permanently deleted"),
          );
        }
      })
      .catch((e: unknown) =>
        toast.error(
          e instanceof Error
            ? e.message
            : x("হয়নি। আবার চেষ্টা করুন।", "Failed. Try again."),
        ),
      )
      .finally(() =>
        setBusy((b) => {
          const next = { ...b };
          delete next[p.id];
          return next;
        }),
      );
  };

  return {
    x, lang, providers, setProviders, trash, savedIds, isSuperAdmin, trashDays, loading, dirty,
    saving, showSecrets, setShowSecrets, busy, results, warn, setWarn,
    setField, setActive, move, add, save, test, realUsage, providerAction,
  };
}

export type StorageProvidersState = ReturnType<typeof useStorageProviders>;
