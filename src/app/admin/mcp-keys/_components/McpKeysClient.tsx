// HatBodol — admin MCP Keys page. Super Admin only.
// Lists keys, creates a new one (plain key shown once, and later
// re-viewable with the Reveal button when the key has a cipher),
// toggles and revokes. The endpoint is /api/mcp; clients authenticate
// with ?key= or Authorization: Bearer.

"use client";

import { toast } from "react-toastify";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiSend } from "@/lib/api";
import { useLang, useT2 } from "@/lib/i18n";
import { Btn, Icon, Pagination, Switch, SkeletonTable } from "@/components/ui";
import { AdminTitle, Card, formatAdminDate } from "@/app/admin/_components/AdminUI";
import {
  DEFAULT_MCP_SCOPES,
  MCP_SCOPES,
  MCP_SCOPE_GROUPS,
  type McpScope,
} from "@/lib/mcp-scopes";
import TotpConfirmModal, {
  responseNeedsTotp,
} from "@/components/auth/TotpConfirmModal";

// The keys API has no paging (keys are few and Super Admin only);
// the list still paginates client-side with the shared component,
// 10 per page, like every other admin list.
const PER_PAGE = 10;

interface McpKey {
  id: string;
  name: string;
  permissions: McpScope[];
  keyPrefix: string;
  isEnabled: boolean;
  lastUsedAt: string | null;
  createdAt: string;
  createdBy: string | null;
}

function ScopeSwitches({
  value,
  onChange,
}: {
  value: McpScope[];
  onChange: (next: McpScope[]) => void;
}) {
  const x = useT2();
  const toggle = (scope: McpScope, on: boolean) =>
    onChange(
      on ? [...value, scope] : value.filter((v) => v !== scope),
    );
  return (
    <div className="grid gap-4">
      <p className="text-[12px] text-muted">
        {x(
          "দেখার অনুমতি সব key-তে ডিফল্ট চালু থাকে। লেখা, মুছে ফেলা, সম্প্রচারের মতো গুরুতর অনুমতি ডিফল্ট বন্ধ, দরকার হলে চালু করুন।",
          "Read permissions are on by default for every key. Serious permissions like write, delete and broadcast are off by default; switch them on only when needed.",
        )}
      </p>
      {MCP_SCOPE_GROUPS.map((group) => {
        const scopes = MCP_SCOPES.filter((scope) => scope.group === group.key);
        if (scopes.length === 0) return null;
        return (
          <div key={group.key} className="grid gap-1.5">
            <div className="text-[13px] font-semibold">
              {x(group.labelBn, group.labelEn)}
            </div>
            <div className="grid gap-1 sm:grid-cols-2">
              {scopes.map((scope) => (
                <div
                  key={scope.key}
                  className="flex items-center gap-3 rounded-[8px] border border-line px-3 py-2 min-h-11"
                >
                  <div className="flex-1 min-w-0">
                    <div className="text-[14px] font-medium">
                      {x(scope.labelBn, scope.labelEn)}
                    </div>
                    <div className="text-[12px] text-muted">
                      {x(scope.descBn, scope.descEn)}
                    </div>
                    <div className="text-[11px] text-muted break-all">
                      {scope.key} · {scope.tools.join(", ")}
                    </div>
                  </div>
                  <Switch
                    on={value.includes(scope.key)}
                    ariaLabel={x(scope.labelBn, scope.labelEn)}
                    onChange={(on) => toggle(scope.key, on)}
                  />
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default function McpKeysClient({
  configuredEndpoint = "",
}: {
  configuredEndpoint?: string;
}) {
  const x = useT2();
  const lang = useLang();
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [createScopes, setCreateScopes] =
    useState<McpScope[]>(DEFAULT_MCP_SCOPES);
  const [editing, setEditing] = useState<McpKey | null>(null);
  const [editName, setEditName] = useState("");
  const [editScopes, setEditScopes] = useState<McpScope[]>([]);
  const [savingEdit, setSavingEdit] = useState(false);
  const [editRetry, setEditRetry] = useState<(() => void) | null>(null);
  const [newKey, setNewKey] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<McpKey | null>(null);
  // Set when the revoke API answers needTwoFactor: the TOTP modal
  // opens and, after a correct code, retries the same revoke once.
  const [totpRetry, setTotpRetry] = useState<(() => void) | null>(null);
  // Same pattern for reveal: the TOTP modal opens and, after a
  // correct code, retries the same reveal once.
  const [revealRetry, setRevealRetry] = useState<(() => void) | null>(null);
  const [revealed, setRevealed] = useState<{ id: string; key: string } | null>(null);
  const [revealingId, setRevealingId] = useState<string | null>(null);
  const [copiedKeyId, setCopiedKeyId] = useState<string | null>(null);
  const [originEndpoint, setOriginEndpoint] = useState("");
  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(() => {
      if (!cancelled) setOriginEndpoint(`${window.location.origin}/api/mcp`);
    }, 0);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, []);

  const {
    data: keysData,
    isPending: loading,
    isError,
  } = useQuery({
    queryKey: ["admin", "mcp-keys"],
    queryFn: async () => {
      const res = await fetch("/api/admin/mcp-keys");
      if (res.status === 403) return { keys: [], forbidden: true };
      if (!res.ok) throw new Error("load failed");
      return (await res.json()) as { keys: McpKey[]; forbidden?: boolean };
    },
  });
  const keys = keysData?.keys ?? [];
  const forbidden = keysData?.forbidden ?? false;
  const [page, setPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil(keys.length / PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const pagedKeys = keys.slice((safePage - 1) * PER_PAGE, safePage * PER_PAGE);

  useEffect(() => {
    if (isError) toast.error(x("তালিকা লোড করা যায়নি।", "Could not load the list."));
  }, [isError, x]);

  const createMutation = useMutation({
    mutationFn: (keyName: string) =>
      apiSend<{ key: string }>("/api/admin/mcp-keys", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: keyName, permissions: createScopes }),
      }),
    onSuccess: (data) => {
      setNewKey(data.key);
      setName("");
      void queryClient.invalidateQueries({ queryKey: ["admin", "mcp-keys"] });
    },
    onError: () => {
      toast.error(x("Key তৈরি করা যায়নি।", "Could not create the key."));
    },
  });
  const creating = createMutation.isPending;

  const create = () => {
    if (!name.trim()) return;
    setNewKey(null);
    createMutation.mutate(name.trim());
  };

  const toggleMutation = useMutation({
    mutationFn: (key: McpKey) =>
      apiSend(`/api/admin/mcp-keys/${key.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isEnabled: !key.isEnabled }),
      }),
    onSuccess: (_d, key) => {
      queryClient.setQueryData<{ keys: McpKey[]; forbidden?: boolean }>(
        ["admin", "mcp-keys"],
        (old) =>
          old
            ? {
                ...old,
                keys: old.keys.map((k) =>
                  k.id === key.id ? { ...k, isEnabled: !k.isEnabled } : k,
                ),
              }
            : old,
      );
    },
    onError: () => {
      toast.error(x("বদল করা যায়নি।", "Could not change."));
    },
  });

  const toggle = (key: McpKey) => {
    toggleMutation.mutate(key);
  };

  const openEdit = (key: McpKey) => {
    setEditing(key);
    setEditName(key.name);
    setEditScopes(key.permissions ?? []);
  };

  const saveEdit = async () => {
    if (!editing || !editName.trim()) return;
    setSavingEdit(true);
    try {
      const res = await fetch(`/api/admin/mcp-keys/${editing.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editName.trim(),
          permissions: editScopes,
        }),
      });
      if (await responseNeedsTotp(res)) {
        setEditRetry(() => () => void saveEdit());
        return;
      }
      if (!res.ok) throw new Error("save failed");
      void queryClient.invalidateQueries({ queryKey: ["admin", "mcp-keys"] });
      setEditing(null);
      toast.success(x("Key আপডেট হয়েছে", "Key updated"));
    } catch {
      toast.error(x("সংরক্ষণ হয়নি।", "Could not save."));
    } finally {
      setSavingEdit(false);
    }
  };

  const remove = async () => {
    if (!confirmDelete) return;
    try {
      const res = await fetch(`/api/admin/mcp-keys/${confirmDelete.id}`, {
        method: "DELETE",
      });
      if (await responseNeedsTotp(res)) {
        setTotpRetry(() => () => void remove());
        return;
      }
      if (!res.ok) throw new Error("delete failed");
      void queryClient.invalidateQueries({ queryKey: ["admin", "mcp-keys"] });
      toast.success(x("Key মুছে ফেলা হয়েছে", "Key deleted"));
    } catch {
      toast.error(x("মুছা যায়নি।", "Could not delete."));
    } finally {
      setConfirmDelete(null);
    }
  };

  const reveal = async (key: McpKey) => {
    setRevealingId(key.id);
    try {
      const res = await fetch(`/api/admin/mcp-keys/${key.id}/reveal`, {
        method: "POST",
      });
      if (await responseNeedsTotp(res)) {
        setRevealRetry(() => () => void reveal(key));
        return;
      }
      if (!res.ok) {
        toast.error(x("Key দেখা যায়নি।", "Could not show the key."));
        return;
      }
      const data = (await res.json()) as { key: string };
      setRevealed({ id: key.id, key: data.key });
    } catch {
      toast.error(x("Key দেখা যায়নি।", "Could not show the key."));
    } finally {
      setRevealingId(null);
    }
  };

  const copyRevealed = async () => {
    if (!revealed) return;
    try {
      await navigator.clipboard.writeText(revealed.key);
      setCopiedKeyId(revealed.id);
      setTimeout(() => setCopiedKeyId(null), 2000);
    } catch {
      /* clipboard unavailable, the key is still visible */
    }
  };

  const copyKey = async () => {
    if (!newKey) return;
    try {
      await navigator.clipboard.writeText(newKey);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard unavailable, the key is still visible */
    }
  };

  if (forbidden) {
    return (
      <Card className="text-center py-10 grid gap-2 justify-items-center">
        <Icon n="Lock" s={28} c="text-muted" />
        <b>{x("শুধু Super Admin", "Super Admin only")}</b>
        <p className="text-[14px] text-muted">
          {x("MCP key শুধু Super Admin তৈরি করতে পারে।", "Only a Super Admin can create MCP keys.")}
        </p>
      </Card>
    );
  }

  const endpoint = configuredEndpoint || originEndpoint || "/api/mcp";

  return (
    <div>
      <AdminTitle
        title={x("MCP Keys", "MCP Keys")}
        sub={x(
          "MCP ক্লায়েন্ট (Claude Desktop, MCP Inspector) এই key দিয়ে /api/mcp-এ যুক্ত হয়। Key শুধু Super Admin তৈরি করতে পারে।",
          "MCP clients (Claude Desktop, MCP Inspector) connect to /api/mcp with these keys. Only a Super Admin can create them.",
        )}
      />

      <Card className="mb-4 grid gap-2">
        <div className="text-[13px] font-semibold text-muted uppercase tracking-wide">
          {x("এন্ডপয়েন্ট", "Endpoint")}
        </div>
        <code className="text-[14px] break-all bg-surface2 rounded-[6px] px-3 py-2">
          {endpoint}
        </code>
        <p className="text-[13px] text-muted">
          {x(
            "দুইভাবে প্রমাণীকরণ: URL-এ ?key=hb_mcp_... অথবা Authorization: Bearer hb_mcp_... হেডার।",
            "Two ways to authenticate: ?key=hb_mcp_... in the URL, or the Authorization: Bearer hb_mcp_... header.",
          )}
        </p>
      </Card>

      <Card className="mb-4">
        <div className="flex gap-2 flex-wrap">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && void create()}
            placeholder={x("Key-এর নাম, যেমন: Claude Desktop", "Key name, e.g. Claude Desktop")}
            className="flex-1 min-w-52 h-11 px-3 rounded-[8px] bg-surface border border-line outline-none focus:border-accent text-[15px]"
          />
          <Btn st={creating || !name.trim() ? "disabled" : "default"} onClick={() => void create()}>
            {creating ? x("তৈরি হচ্ছে…", "Creating…") : x("নতুন Key", "New key")}
          </Btn>
        </div>
        <div className="mt-4 grid gap-2">
          <div className="text-[13px] font-semibold text-muted uppercase tracking-wide">
            {x("অনুমতি", "Permissions")}
          </div>
          <ScopeSwitches value={createScopes} onChange={setCreateScopes} />
          <p className="text-[12px] text-muted">
            {x(
              "পরে যেকোনো সময় নাম ও অনুমতি বদলানো যাবে। অনুমতি বদলাতে 2FA লাগবে।",
              "Name and permissions can be changed anytime later. Permission changes need 2FA.",
            )}
          </p>
        </div>
        {newKey && (
          <div className="mt-4 grid gap-2">
            <div className="flex items-center gap-2">
              <code className="flex-1 min-w-0 break-all bg-surface2 rounded-[6px] px-3 py-2 text-[13px]">
                {newKey}
              </code>
              <Btn size="sm" v="secondary" icon="Copy" onClick={() => void copyKey()}>
                {copied ? x("কপি হয়েছে", "Copied") : x("কপি", "Copy")}
              </Btn>
            </div>
            <p className="text-[13px] text-muted">
              {x(
                "এখনই কপি করে নিরাপদ জায়গায় রাখুন। পরে দরকার হলে Reveal বোতাম দিয়ে আবার দেখা যাবে।",
                "Copy it now and store it safely. You can view it again later with the Reveal button.",
              )}
            </p>
          </div>
        )}
      </Card>

      <Card className="p-0 overflow-hidden">
        {loading ? (
          <SkeletonTable rows={4} columns={4} label={x("MCP কী লোড হচ্ছে", "Loading MCP keys")} className="rounded-none border-0" />
        ) : keys.length === 0 ? (
          <p className="p-4 text-[14px] text-muted">
            {x("এখনো কোনো key নেই।", "No keys yet.")}
          </p>
        ) : (
          <ul>
            {pagedKeys.map((k) => (
              <li
                key={k.id}
                className="px-3 py-2 border-b border-dashed border-line last:border-0"
              >
                <div className="flex items-center gap-2 min-h-12 flex-wrap">
                  <Icon n="KeyRound" s={16} c="text-muted shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className={`text-[14px] font-medium truncate ${k.isEnabled ? "" : "text-muted"}`}>
                      {k.name}
                    </div>
                    <div className="text-[12px] text-muted truncate">
                      {k.keyPrefix}… ·{" "}
                      {x(
                        `${(k.permissions ?? []).length}টি অনুমতি`,
                        `${(k.permissions ?? []).length} permissions`,
                      )}{" "}
                      ·{" "}
                      {k.lastUsedAt
                        ? `${x("শেষ ব্যবহার", "Last used")}: ${formatAdminDate(k.lastUsedAt, lang)}`
                        : x("কখনো ব্যবহার হয়নি", "Never used")}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => openEdit(k)}
                    aria-label={x("নাম ও অনুমতি বদলান", "Edit name and permissions")}
                    title={x("নাম ও অনুমতি বদলান", "Edit name and permissions")}
                    className="w-11 h-11 grid place-items-center rounded-[6px] hover:bg-surface2 cursor-pointer shrink-0"
                  >
                    <Icon n="Pencil" s={16} c="text-muted" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void reveal(k)}
                      aria-label={x("Key দেখুন", "Reveal key")}
                    title={x("Key দেখুন", "Reveal key")}
                    className="w-9 h-9 grid place-items-center rounded-[6px] hover:bg-surface2 cursor-pointer shrink-0"
                  >
                    <Icon n="Eye" s={16} c="text-muted" />
                  </button>
                  <Switch on={k.isEnabled} onChange={() => void toggle(k)} />
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(k)}
                    aria-label={x("মুছে ফেলুন", "Delete")}
                    className="w-9 h-9 grid place-items-center rounded-[6px] hover:bg-surface2 cursor-pointer shrink-0"
                  >
                    <Icon n="Trash2" s={16} c="text-bad" />
                  </button>
                </div>
                {revealingId === k.id && (
                  <p className="text-[13px] text-muted mt-1">
                    {x("যাচাই হচ্ছে…", "Verifying…")}
                  </p>
                )}
                {revealed?.id === k.id && (
                  <div className="flex items-center gap-2 mt-2">
                    <code className="flex-1 min-w-0 break-all bg-surface2 rounded-[6px] px-3 py-2 text-[13px]">
                      {revealed.key}
                    </code>
                    <Btn size="sm" v="secondary" icon="Copy" onClick={() => void copyRevealed()}>
                      {copiedKeyId === k.id ? x("কপি হয়েছে", "Copied") : x("কপি", "Copy")}
                    </Btn>
                    <button
                      type="button"
                      onClick={() => setRevealed(null)}
                      aria-label={x("লুকান", "Hide")}
                      title={x("লুকান", "Hide")}
                      className="w-9 h-9 grid place-items-center rounded-[6px] hover:bg-surface2 cursor-pointer shrink-0"
                    >
                      <Icon n="EyeOff" s={16} c="text-muted" />
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>

      <div className="mt-4">
        <Pagination
          page={safePage}
          totalPages={totalPages}
          total={keys.length}
          perPage={PER_PAGE}
          onChange={setPage}
        />
      </div>

      {editing && !editRetry && (
        <div className="fixed inset-0 z-50 grid place-items-center p-4">
          <button
            type="button"
            aria-label={x("বন্ধ", "Close")}
            onClick={() => setEditing(null)}
            className="absolute inset-0 bg-black/50"
          />
          <div className="relative bg-surface border border-line rounded-lg shadow-xl grid w-full sm:w-[760px] max-h-[90vh]">
            <div className="p-5 pb-3">
              <h3 className="font-serif font-bold text-[19px]">
                {x("Key সম্পাদনা", "Edit key")}
              </h3>
            </div>
            <div className="px-5 grid gap-4 overflow-y-auto">
              <label className="grid gap-1.5">
                <span className="text-[13px] font-semibold text-muted uppercase tracking-wide">
                  {x("নাম", "Name")}
                </span>
                <input
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  maxLength={80}
                  className="h-11 px-3 rounded-[8px] bg-surface border border-line outline-none focus:border-accent text-[15px]"
                />
              </label>
              <div className="grid gap-2">
                <div className="text-[13px] font-semibold text-muted uppercase tracking-wide">
                  {x("অনুমতি", "Permissions")}
                </div>
                <ScopeSwitches value={editScopes} onChange={setEditScopes} />
                <p className="text-[12px] text-muted">
                  {x(
                    "বদল সাথে সাথে কার্যকর হবে। অনুমতি বদলাতে 2FA যাচাই লাগবে।",
                    "Changes take effect immediately. Permission changes need 2FA verification.",
                  )}
                </p>
              </div>
            </div>
            <div className="p-5 pt-3 flex gap-2 justify-end">
              <Btn v="secondary" onClick={() => setEditing(null)}>
                {x("বাতিল", "Cancel")}
              </Btn>
              <Btn
                st={savingEdit || !editName.trim() ? "disabled" : "default"}
                onClick={() => void saveEdit()}
              >
                {savingEdit ? x("সংরক্ষণ হচ্ছে…", "Saving…") : x("সংরক্ষণ করুন", "Save")}
              </Btn>
            </div>
          </div>
        </div>
      )}

      {confirmDelete && !totpRetry && !revealRetry && (
        <div className="fixed inset-0 z-50 grid place-items-center p-4">
          <button
            type="button"
            aria-label={x("বন্ধ", "Close")}
            onClick={() => setConfirmDelete(null)}
            className="absolute inset-0 bg-black/50"
          />
          <div className="relative bg-surface border border-line rounded-lg shadow-xl p-5 grid gap-4 w-full sm:w-[440px]">
            <h3 className="font-serif font-bold text-[19px]">{x("Key মুছে ফেলবেন?", "Delete this key?")}</h3>
            <p className="text-[14px] text-muted">
              <b className="text-ink">{confirmDelete.name}</b>
              {x(
                " মুছলে এই key দিয়ে আর কেউ MCP-তে যুক্ত হতে পারবে না।",
                " will stop working for every client that uses it.",
              )}
            </p>
            <div className="flex gap-2 justify-end">
              <Btn v="secondary" onClick={() => setConfirmDelete(null)}>
                {x("বাতিল", "Cancel")}
              </Btn>
              <Btn v="danger" onClick={() => void remove()}>
                {x("মুছে ফেলুন", "Delete")}
              </Btn>
            </div>
          </div>
        </div>
      )}

      {(totpRetry || revealRetry || editRetry) && (
        <TotpConfirmModal
          title={
            revealRetry
              ? x("Key দেখার আগে যাচাই করুন", "Verify before revealing the key")
              : undefined
          }
          onClose={() => {
            setTotpRetry(null);
            setRevealRetry(null);
            setEditRetry(null);
          }}
          onVerified={() => {
            const retry = totpRetry ?? revealRetry ?? editRetry;
            setTotpRetry(null);
            setRevealRetry(null);
            setEditRetry(null);
            retry?.();
          }}
        />
      )}

      
    </div>
  );
}
