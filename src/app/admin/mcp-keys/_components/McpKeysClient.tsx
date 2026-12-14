// HatBodol — admin MCP Keys page. Super Admin only.
// Lists keys, creates a new one (plain key shown once, and later
// re-viewable with the Reveal button), toggles and revokes. The
// endpoint is /api/mcp; clients authenticate with ?key= or
// Authorization: Bearer.
//
// Create and edit share ONE modal component (McpKeyModal): fixed
// header, scrollable body (name, then permission groups), fixed
// footer with Cancel and Create/Save. There is no inline create
// form and no second, different-looking edit dialog.

"use client";

import { toast } from "react-toastify";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiSend } from "@/lib/api";
import { num, useLang, useT2 } from "@/lib/i18n";
import {
  Badge,
  Btn,
  Icon,
  Modal,
  Pagination,
  Switch,
  SkeletonTable,
} from "@/components/ui";
import {
  AdminTitle,
  Card,
  formatAdminDate,
} from "@/app/admin/_components/AdminUI";
import {
  ALL_MCP_SCOPES,
  DEFAULT_MCP_SCOPES,
  MCP_SCOPES,
  MCP_SCOPE_GROUPS,
  READ_MCP_SCOPES,
  type McpScope,
} from "@/lib/mcp-scopes";
import TotpConfirmModal, {
  responseNeedsTotp,
} from "@/components/auth/TotpConfirmModal";

// The keys API has no paging (keys are few and Super Admin only);
// the list still paginates client-side with the shared component,
// 10 per page, like every other admin list.
const PER_PAGE = 10;
const NAME_MAX = 80;

interface McpKey {
  id: string;
  name: string;
  permissions: McpScope[];
  keyPrefix: string;
  isEnabled: boolean;
  lastUsedAt: string | null;
  expiresAt: string | null;
  createdAt: string;
  createdBy: string | null;
}

/** Expiry choices for the create/edit modal. "keep" only appears in
 *  edit mode (leave the current expiry untouched). */
const EXPIRY_OPTIONS: { value: string; bn: string; en: string }[] = [
  { value: "keep", bn: "অপরিবর্তিত রাখুন", en: "Keep current expiry" },
  { value: "0", bn: "কখনো মেয়াদ শেষ হবে না", en: "Never expires" },
  { value: "7", bn: "৭ দিন", en: "7 days" },
  { value: "30", bn: "৩০ দিন", en: "30 days" },
  { value: "90", bn: "৯০ দিন", en: "90 days" },
  { value: "365", bn: "১ বছর", en: "1 year" },
];

/** Permission groups as masonry cards: natural heights pack
 *  tightly, so an odd number of groups leaves no empty cell. */
function ScopeSwitches({
  value,
  onChange,
}: {
  value: McpScope[];
  onChange: (next: McpScope[]) => void;
}) {
  const x = useT2();
  const lang = useLang();
  const toggle = (scope: McpScope, on: boolean) =>
    onChange(on ? [...value, scope] : value.filter((v) => v !== scope));
  const readOn = READ_MCP_SCOPES.filter((s) => value.includes(s)).length;
  const seriousOn = value.length - readOn;
  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <Badge t="acc">
          {x(
            `দেখার অনুমতি ${num(readOn, lang)}/${num(READ_MCP_SCOPES.length, lang)}`,
            `Read ${readOn}/${READ_MCP_SCOPES.length}`,
          )}
        </Badge>
        <Badge t={seriousOn > 0 ? "warn" : "mute"}>
          {x(
            `গুরুতর অনুমতি ${num(seriousOn, lang)}/${num(ALL_MCP_SCOPES.length - READ_MCP_SCOPES.length, lang)}`,
            `Serious ${seriousOn}/${ALL_MCP_SCOPES.length - READ_MCP_SCOPES.length}`,
          )}
        </Badge>
        <span className="flex-1" />
        <Btn
          size="sm"
          v="secondary"
          onClick={() => onChange([...DEFAULT_MCP_SCOPES])}
        >
          {x("ডিফল্টে ফিরুন", "Reset to defaults")}
        </Btn>
      </div>
      <p className="text-[12.5px] text-muted leading-relaxed">
        {x(
          "দেখার অনুমতি সব key-তে ডিফল্ট চালু থাকে। লেখা, মুছে ফেলা, সম্প্রচারের মতো গুরুতর অনুমতি ডিফল্ট বন্ধ, দরকার হলে চালু করুন।",
          "Read permissions are on by default for every key. Serious permissions like write, delete and broadcast are off by default; switch them on only when needed.",
        )}
      </p>
      <div className="columns-1 md:columns-2 gap-3">
        {MCP_SCOPE_GROUPS.map((group) => {
          const scopes = MCP_SCOPES.filter((scope) => scope.group === group.key);
          if (scopes.length === 0) return null;
          const groupOn = scopes.filter((s) => value.includes(s.key)).length;
          return (
            <section
              key={group.key}
              className="mb-3 break-inside-avoid rounded-lg border border-line bg-surface2/50 p-3 grid gap-2"
            >
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-[13px] font-semibold">
                  {x(group.labelBn, group.labelEn)}
                </h4>
                <span className="text-[11.5px] text-muted tabular-nums">
                  {num(groupOn, lang)}/{num(scopes.length, lang)}
                </span>
              </div>
              {scopes.map((scope) => (
                <div
                  key={scope.key}
                  className="flex items-start gap-3 rounded-[8px] border border-line bg-surface px-3 py-2.5"
                >
                  <div className="flex-1 min-w-0">
                    <div className="text-[14px] font-medium leading-snug">
                      {x(scope.labelBn, scope.labelEn)}
                    </div>
                    <div className="text-[12px] text-muted leading-snug mt-0.5">
                      {x(scope.descBn, scope.descEn)}
                    </div>
                    <div className="text-[11px] text-muted break-all mt-1 font-mono">
                      {scope.tools.join(", ")}
                    </div>
                  </div>
                  <Switch
                    on={value.includes(scope.key)}
                    ariaLabel={x(scope.labelBn, scope.labelEn)}
                    onChange={(on) => toggle(scope.key, on)}
                  />
                </div>
              ))}
            </section>
          );
        })}
      </div>
    </div>
  );
}

/**
 * The one create/edit dialog. Fixed header and footer, only the
 * body scrolls. Name first, permissions after, submit in the
 * footer after everything it submits.
 */
/** Human label for a key's expiry, with an "expired" flag. */
function expiryInfo(expiresAt: string | null): { expired: boolean; label: string } {
  if (!expiresAt) return { expired: false, label: "never" };
  return { expired: Date.parse(expiresAt) <= Date.now(), label: expiresAt };
}

function McpKeyModal({
  mode,
  name,
  scopes,
  expiry,
  saving,
  onName,
  onScopes,
  onExpiry,
  onCancel,
  onSubmit,
}: {
  mode: "create" | "edit";
  name: string;
  scopes: McpScope[];
  expiry: string;
  saving: boolean;
  onName: (v: string) => void;
  onScopes: (v: McpScope[]) => void;
  onExpiry: (v: string) => void;
  onCancel: () => void;
  onSubmit: () => void;
}) {
  const x = useT2();
  const lang = useLang();
  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-3 sm:p-4">
      <button
        type="button"
        aria-label={x("বন্ধ", "Close")}
        onClick={onCancel}
        className="absolute inset-0 bg-black/50"
      />
      <div className="relative w-full md:w-4/5 lg:w-3/4 xl:w-2/3">
        <Modal
          w="w-full"
          onClose={onCancel}
          closeLabel={x("বন্ধ", "Close")}
          title={
            mode === "create"
              ? x("নতুন MCP Key তৈরি করুন", "Create a new MCP key")
              : x("MCP Key সম্পাদনা", "Edit MCP key")
          }
          sub={x(
            "নাম দিন, তারপর এই key কোন কোন কাজ করতে পারবে তা ঠিক করুন।",
            "Give it a name, then choose exactly what this key may do.",
          )}
          foot={
            <>
              <Btn v="secondary" onClick={onCancel}>
                {x("বাতিল", "Cancel")}
              </Btn>
              <Btn
                icon={mode === "create" ? "KeyRound" : "Check"}
                st={saving || !name.trim() ? "disabled" : "default"}
                onClick={onSubmit}
              >
                {saving
                  ? mode === "create"
                    ? x("তৈরি হচ্ছে…", "Creating…")
                    : x("সংরক্ষণ হচ্ছে…", "Saving…")
                  : mode === "create"
                    ? x("Key তৈরি করুন", "Create key")
                    : x("সংরক্ষণ করুন", "Save changes")}
              </Btn>
            </>
          }
        >
          <label className="grid gap-1.5">
            <span className="flex items-baseline justify-between gap-2">
              <span className="text-[13px] font-semibold">
                {x("Key-এর নাম", "Key name")}{" "}
                <span className="text-bad" aria-hidden>
                  *
                </span>
              </span>
              <span className="text-[11.5px] text-muted tabular-nums">
                {num(name.length, lang)}/{num(NAME_MAX, lang)}
              </span>
            </span>
            <input
              value={name}
              autoFocus
              maxLength={NAME_MAX}
              onChange={(e) => onName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && name.trim() && onSubmit()}
              placeholder={x(
                "যেমন: Claude Desktop, MCP Inspector",
                "e.g. Claude Desktop, MCP Inspector",
              )}
              className="h-11 px-3 rounded-lg bg-surface border border-line outline-none focus:border-accent text-[15px] w-full sm:w-2/3"
            />
            <span className="text-[12px] text-muted">
              {x(
                "কোন ক্লায়েন্ট এই key ব্যবহার করবে, সেই নাম দিন। পরে বদলানো যাবে।",
                "Name the client that will use this key. You can rename it later.",
              )}
            </span>
          </label>

          <label className="grid gap-1.5">
            <span className="text-[13px] font-semibold">
              {x("মেয়াদ", "Expiry")}
            </span>
            <select
              value={expiry}
              onChange={(e) => onExpiry(e.target.value)}
              className="h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] w-full sm:w-2/3"
            >
              {EXPIRY_OPTIONS.filter(
                (o) => mode === "edit" || o.value !== "keep",
              ).map((o) => (
                <option key={o.value} value={o.value}>
                  {x(o.bn, o.en)}
                </option>
              ))}
            </select>
            <span className="text-[12px] text-muted">
              {x(
                "মেয়াদ শেষ হলে key আপনি বন্ধ না করলেও নিজে থেকেই কাজ করা বন্ধ করবে। সবচেয়ে নিরাপদ ক্লায়েন্টের জন্য নির্দিষ্ট দিন, নিজের জন্য কখনো নয়।",
                "After expiry the key stops working on its own, even if you leave it enabled. Use days for shared clients; never for your own.",
              )}
            </span>
          </label>

          <div className="grid gap-2">
            <h4 className="text-[13px] font-semibold">
              {x("অনুমতি", "Permissions")}
            </h4>
            <ScopeSwitches value={scopes} onChange={onScopes} />
            <p className="text-[12px] text-muted">
              {mode === "create"
                ? x(
                    "পরে যেকোনো সময় নাম ও অনুমতি বদলানো যাবে। অনুমতি বদলাতে 2FA লাগবে।",
                    "Name and permissions can be changed anytime later. Permission changes need 2FA.",
                  )
                : x(
                    "বদল সাথে সাথে কার্যকর হবে। অনুমতি বদলাতে 2FA যাচাই লাগবে।",
                    "Changes take effect immediately. Permission changes need 2FA verification.",
                  )}
            </p>
          </div>
        </Modal>
      </div>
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
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [createScopes, setCreateScopes] =
    useState<McpScope[]>(DEFAULT_MCP_SCOPES);
  const [createExpiry, setCreateExpiry] = useState("0");
  const [editing, setEditing] = useState<McpKey | null>(null);
  const [editName, setEditName] = useState("");
  const [editScopes, setEditScopes] = useState<McpScope[]>([]);
  const [editExpiry, setEditExpiry] = useState("keep");
  const [savingEdit, setSavingEdit] = useState(false);
  const [editRetry, setEditRetry] = useState<(() => void) | null>(null);
  const [newKey, setNewKey] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [copiedEndpoint, setCopiedEndpoint] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<McpKey | null>(null);
  const [totpRetry, setTotpRetry] = useState<(() => void) | null>(null);
  const [revealRetry, setRevealRetry] = useState<(() => void) | null>(null);
  const [revealed, setRevealed] = useState<{ id: string; key: string } | null>(null);
  const [revealingId, setRevealingId] = useState<string | null>(null);
  const [rotatingId, setRotatingId] = useState<string | null>(null);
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
        body: JSON.stringify({
          name: keyName,
          permissions: createScopes,
          expiresInDays: Number(createExpiry),
        }),
      }),
    onSuccess: (data) => {
      setNewKey(data.key);
      setName("");
      setCreateScopes(DEFAULT_MCP_SCOPES);
      setCreateExpiry("0");
      setCreating(false);
      void queryClient.invalidateQueries({ queryKey: ["admin", "mcp-keys"] });
    },
    onError: () => {
      toast.error(x("Key তৈরি করা যায়নি।", "Could not create the key."));
    },
  });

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

  const openEdit = (key: McpKey) => {
    setEditing(key);
    setEditName(key.name);
    setEditScopes(key.permissions ?? []);
    setEditExpiry("keep");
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
          ...(editExpiry !== "keep"
            ? { expiresInDays: Number(editExpiry) }
            : {}),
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

  const rotate = async (key: McpKey) => {
    setRotatingId(key.id);
    try {
      const res = await fetch(`/api/admin/mcp-keys/${key.id}/rotate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      if (await responseNeedsTotp(res)) {
        setTotpRetry(() => () => void rotate(key));
        return;
      }
      if (!res.ok) throw new Error("rotate failed");
      const data = (await res.json()) as { key: string };
      setNewKey(data.key);
      void queryClient.invalidateQueries({ queryKey: ["admin", "mcp-keys"] });
      toast.success(
        x("নতুন key তৈরি হয়েছে, পুরোনোটি বন্ধ", "New key created, old one disabled"),
      );
    } catch {
      toast.error(x("Rotate করা যায়নি।", "Could not rotate."));
    } finally {
      setRotatingId(null);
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

  const copyText = async (text: string, done: () => void) => {
    try {
      await navigator.clipboard.writeText(text);
      done();
      setTimeout(() => {
        setCopied(false);
        setCopiedEndpoint(false);
        setCopiedKeyId(null);
      }, 2000);
    } catch {
      /* clipboard unavailable, the value is still visible */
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
        actions={
          <Btn
            icon="Plus"
            onClick={() => {
              setName("");
              setCreateScopes(DEFAULT_MCP_SCOPES);
              setCreating(true);
            }}
          >
            {x("নতুন MCP Key", "Create new MCP key")}
          </Btn>
        }
      />

      <Card className="mb-4 grid gap-2">
        <div className="text-[13px] font-semibold text-muted uppercase tracking-wide">
          {x("এন্ডপয়েন্ট", "Endpoint")}
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <code className="flex-1 min-w-52 text-[14px] break-all bg-surface2 rounded-[6px] px-3 py-2.5">
            {endpoint}
          </code>
          <Btn
            size="sm"
            v="secondary"
            icon={copiedEndpoint ? "Check" : "Copy"}
            onClick={() => void copyText(endpoint, () => setCopiedEndpoint(true))}
          >
            {copiedEndpoint ? x("কপি হয়েছে", "Copied") : x("কপি করুন", "Copy")}
          </Btn>
        </div>
        <p className="text-[13px] text-muted">
          {x(
            "দুইভাবে প্রমাণীকরণ: URL-এ ?key=hb_mcp_... অথবা Authorization: Bearer hb_mcp_... হেডার।",
            "Two ways to authenticate: ?key=hb_mcp_... in the URL, or the Authorization: Bearer hb_mcp_... header.",
          )}
        </p>
      </Card>

      {newKey && (
        <Card className="mb-4 grid gap-2 border-accent">
          <b className="text-[14px]">{x("নতুন Key তৈরি হয়েছে", "New key created")}</b>
          <div className="flex items-center gap-2 flex-wrap">
            <code className="flex-1 min-w-52 break-all bg-surface2 rounded-[6px] px-3 py-2.5 text-[13px]">
              {newKey}
            </code>
            <Btn
              size="sm"
              v="secondary"
              icon={copied ? "Check" : "Copy"}
              onClick={() => void copyText(newKey, () => setCopied(true))}
            >
              {copied ? x("কপি হয়েছে", "Copied") : x("কপি করুন", "Copy")}
            </Btn>
            <Btn size="sm" v="ghost" icon="X" onClick={() => setNewKey(null)}>
              {x("বন্ধ", "Dismiss")}
            </Btn>
          </div>
          <p className="text-[13px] text-muted">
            {x(
              "এখনই কপি করে নিরাপদ জায়গায় রাখুন। পরে দরকার হলে Reveal বোতাম দিয়ে আবার দেখা যাবে।",
              "Copy it now and store it safely. You can view it again later with the Reveal button.",
            )}
          </p>
        </Card>
      )}

      <Card className="p-0 overflow-hidden">
        {loading ? (
          <SkeletonTable rows={4} columns={4} label={x("MCP কী লোড হচ্ছে", "Loading MCP keys")} className="rounded-none border-0" />
        ) : keys.length === 0 ? (
          <div className="p-8 grid gap-3 justify-items-center text-center">
            <span className="w-12 h-12 rounded-full bg-surface2 grid place-items-center text-muted">
              <Icon n="KeyRound" s={24} />
            </span>
            <b>{x("এখনো কোনো key নেই", "No keys yet")}</b>
            <p className="text-[14px] text-muted sm:w-2/3 lg:w-1/2">
              {x(
                "প্রথম key তৈরি করুন, তারপর MCP ক্লায়েন্টে এন্ডপয়েন্ট আর key বসিয়ে যুক্ত হোন।",
                "Create your first key, then connect an MCP client with the endpoint and the key.",
              )}
            </p>
            <Btn icon="Plus" onClick={() => setCreating(true)}>
              {x("নতুন MCP Key", "Create new MCP key")}
            </Btn>
          </div>
        ) : (
          <>
            <div
              className="hidden lg:grid grid-cols-[2fr_1fr_1fr_1.4fr_auto] gap-3 px-4 py-2.5 border-b border-line bg-surface2/60 text-[12px] font-semibold text-muted uppercase tracking-wide"
              aria-hidden
            >
              <span>{x("Key", "Key")}</span>
              <span>{x("অনুমতি", "Permissions")}</span>
              <span>{x("অবস্থা", "Status")}</span>
              <span>{x("তৈরি ও শেষ ব্যবহার", "Created & last used")}</span>
              <span>{x("কাজ", "Actions")}</span>
            </div>
            <ul>
              {pagedKeys.map((k) => {
                const readCount = READ_MCP_SCOPES.filter((s) =>
                  (k.permissions ?? []).includes(s),
                ).length;
                const seriousCount = (k.permissions ?? []).length - readCount;
                return (
                  <li
                    key={k.id}
                    className="px-4 py-3 border-b border-dashed border-line last:border-0"
                  >
                    <div className="grid gap-3 lg:grid-cols-[2fr_1fr_1fr_1.4fr_auto] lg:items-center">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <span className="w-9 h-9 rounded-lg bg-accent-s text-accent grid place-items-center shrink-0">
                          <Icon n="KeyRound" s={17} />
                        </span>
                        <span className="min-w-0">
                          <span
                            className={`block text-[14.5px] font-semibold truncate ${k.isEnabled ? "" : "text-muted"}`}
                          >
                            {k.name}
                          </span>
                          <span className="block text-[12px] text-muted font-mono truncate">
                            {k.keyPrefix}…
                          </span>
                        </span>
                      </div>
                      <div className="text-[13px]">
                        <span className="font-semibold tabular-nums">
                          {num((k.permissions ?? []).length, lang)}
                        </span>{" "}
                        <span className="text-muted">
                          {x(
                            `টি (দেখা ${num(readCount, lang)}, গুরুতর ${num(seriousCount, lang)})`,
                            `(${readCount} read, ${seriousCount} serious)`,
                          )}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Switch
                          on={k.isEnabled}
                          ariaLabel={x("Key চালু বা বন্ধ করুন", "Enable or disable key")}
                          onChange={() => toggleMutation.mutate(k)}
                        />
                        <Badge t={k.isEnabled ? "ok" : "mute"}>
                          {k.isEnabled ? x("চালু", "Enabled") : x("বন্ধ", "Disabled")}
                        </Badge>
                      </div>
                      <div className="text-[12.5px] text-muted grid gap-0.5">
                        <span>
                          {x("তৈরি", "Created")}: {formatAdminDate(k.createdAt, lang)}
                          {k.createdBy ? ` · ${k.createdBy}` : ""}
                        </span>
                        <span>
                          {k.lastUsedAt
                            ? `${x("শেষ ব্যবহার", "Last used")}: ${formatAdminDate(k.lastUsedAt, lang)}`
                            : x("কখনো ব্যবহার হয়নি", "Never used")}
                        </span>
                        <span className={expiryInfo(k.expiresAt).expired ? "text-bad" : ""}>
                          {k.expiresAt
                            ? expiryInfo(k.expiresAt).expired
                              ? `${x("মেয়াদ শেষ", "Expired")}: ${formatAdminDate(k.expiresAt, lang)}`
                              : `${x("মেয়াদ", "Expires")}: ${formatAdminDate(k.expiresAt, lang)}`
                            : x("মেয়াদ নেই", "No expiry")}
                        </span>
                      </div>
                      <div className="flex gap-1.5 flex-wrap">
                        <Btn size="sm" v="secondary" icon="Pencil" onClick={() => openEdit(k)}>
                          {x("সম্পাদনা", "Edit")}
                        </Btn>
                        <Btn
                          size="sm"
                          v="secondary"
                          icon="Eye"
                          st={revealingId === k.id ? "disabled" : "default"}
                          onClick={() => void reveal(k)}
                        >
                          {revealingId === k.id
                            ? x("যাচাই হচ্ছে…", "Verifying…")
                            : x("Key দেখুন", "Reveal")}
                        </Btn>
                        <Btn
                          size="sm"
                          v="secondary"
                          icon="RefreshCw"
                          st={rotatingId === k.id ? "disabled" : "default"}
                          onClick={() => void rotate(k)}
                        >
                          {rotatingId === k.id
                            ? x("বদল হচ্ছে…", "Rotating…")
                            : x("Rotate", "Rotate")}
                        </Btn>
                        <Btn
                          size="sm"
                          v="danger"
                          icon="Trash2"
                          onClick={() => setConfirmDelete(k)}
                        >
                          {x("মুছুন", "Delete")}
                        </Btn>
                      </div>
                    </div>
                    {revealed?.id === k.id && (
                      <div className="flex items-center gap-2 mt-3 flex-wrap">
                        <code className="flex-1 min-w-52 break-all bg-surface2 rounded-[6px] px-3 py-2.5 text-[13px]">
                          {revealed.key}
                        </code>
                        <Btn
                          size="sm"
                          v="secondary"
                          icon={copiedKeyId === k.id ? "Check" : "Copy"}
                          onClick={() =>
                            void copyText(revealed.key, () => setCopiedKeyId(k.id))
                          }
                        >
                          {copiedKeyId === k.id ? x("কপি হয়েছে", "Copied") : x("কপি করুন", "Copy")}
                        </Btn>
                        <Btn size="sm" v="ghost" icon="EyeOff" onClick={() => setRevealed(null)}>
                          {x("লুকান", "Hide")}
                        </Btn>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </>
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

      {creating && (
        <McpKeyModal
          mode="create"
          name={name}
          scopes={createScopes}
          expiry={createExpiry}
          saving={createMutation.isPending}
          onName={setName}
          onScopes={setCreateScopes}
          onExpiry={setCreateExpiry}
          onCancel={() => setCreating(false)}
          onSubmit={create}
        />
      )}

      {editing && !editRetry && (
        <McpKeyModal
          mode="edit"
          name={editName}
          scopes={editScopes}
          expiry={editExpiry}
          saving={savingEdit}
          onName={setEditName}
          onScopes={setEditScopes}
          onExpiry={setEditExpiry}
          onCancel={() => setEditing(null)}
          onSubmit={() => void saveEdit()}
        />
      )}

      {confirmDelete && !totpRetry && !revealRetry && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 grid place-items-center p-4">
          <button
            type="button"
            aria-label={x("বন্ধ", "Close")}
            onClick={() => setConfirmDelete(null)}
            className="absolute inset-0 bg-black/50"
          />
          <div className="relative w-full sm:w-2/3 lg:w-1/2 xl:w-2/5">
            <Modal
              w="w-full"
              onClose={() => setConfirmDelete(null)}
              closeLabel={x("বন্ধ", "Close")}
              title={x("Key মুছে ফেলবেন?", "Delete this key?")}
              foot={
                <>
                  <Btn v="secondary" onClick={() => setConfirmDelete(null)}>
                    {x("বাতিল", "Cancel")}
                  </Btn>
                  <Btn v="danger" icon="Trash2" onClick={() => void remove()}>
                    {x("মুছে ফেলুন", "Delete")}
                  </Btn>
                </>
              }
            >
              <p className="text-[14px] text-muted">
                <b className="text-ink">{confirmDelete.name}</b>
                {x(
                  " মুছলে এই key দিয়ে আর কেউ MCP-তে যুক্ত হতে পারবে না।",
                  " will stop working for every client that uses it.",
                )}
              </p>
            </Modal>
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
