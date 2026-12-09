// HatBodol — admin MCP Keys page. Super Admin only.
// Lists keys, creates a new one (plain key shown once), toggles
// and revokes. The endpoint is /api/mcp; clients authenticate
// with ?key= or Authorization: Bearer.

"use client";

import { useCallback, useEffect, useState } from "react";
import { useT2 } from "@/lib/i18n";
import { Btn, Icon, Switch } from "@/components/ui";
import { AdminTitle, Card } from "@/app/admin/_components/AdminUI";
import TotpConfirmModal, {
  responseNeedsTotp,
} from "@/components/auth/TotpConfirmModal";

interface McpKey {
  id: string;
  name: string;
  keyPrefix: string;
  isEnabled: boolean;
  lastUsedAt: string | null;
  createdAt: string;
  createdBy: string | null;
}

export default function McpKeysClient() {
  const x = useT2();
  const [keys, setKeys] = useState<McpKey[]>([]);
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);
  const [name, setName] = useState("");
  const [creating, setCreating] = useState(false);
  const [newKey, setNewKey] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<McpKey | null>(null);
  // Set when the revoke API answers needTwoFactor: the TOTP modal
  // opens and, after a correct code, retries the same revoke once.
  const [totpRetry, setTotpRetry] = useState<(() => void) | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/mcp-keys");
      if (res.status === 403) {
        setForbidden(true);
        return;
      }
      if (!res.ok) throw new Error("load failed");
      const data = await res.json();
      setKeys(data.keys);
    } catch {
      setToast(x("তালিকা লোড করা যায়নি।", "Could not load the list."));
    } finally {
      setLoading(false);
    }
  }, [x]);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/mcp-keys")
      .then((res) => {
        if (cancelled) return;
        if (res.status === 403) {
          setForbidden(true);
          setLoading(false);
          return;
        }
        if (!res.ok) throw new Error("load failed");
        return res.json();
      })
      .then((data) => {
        if (cancelled || !data) return;
        setKeys(data.keys);
        setLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setToast(x("তালিকা লোড করা যায়নি।", "Could not load the list."));
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [x]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2500);
    return () => clearTimeout(t);
  }, [toast]);

  const create = async () => {
    if (!name.trim()) return;
    setCreating(true);
    setNewKey(null);
    try {
      const res = await fetch("/api/admin/mcp-keys", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim() }),
      });
      if (!res.ok) throw new Error("create failed");
      const data = await res.json();
      setNewKey(data.key);
      setName("");
      void load();
    } catch {
      setToast(x("Key তৈরি করা যায়নি।", "Could not create the key."));
    } finally {
      setCreating(false);
    }
  };

  const toggle = async (key: McpKey) => {
    try {
      const res = await fetch(`/api/admin/mcp-keys/${key.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isEnabled: !key.isEnabled }),
      });
      if (!res.ok) throw new Error("toggle failed");
      setKeys((prev) =>
        prev.map((k) => (k.id === key.id ? { ...k, isEnabled: !k.isEnabled } : k)),
      );
    } catch {
      setToast(x("বদল করা যায়নি।", "Could not change."));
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
      setKeys((prev) => prev.filter((k) => k.id !== confirmDelete.id));
      setToast(x("Key মুছে ফেলা হয়েছে", "Key deleted"));
    } catch {
      setToast(x("মুছা যায়নি।", "Could not delete."));
    } finally {
      setConfirmDelete(null);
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

  const endpoint =
    typeof window !== "undefined" ? `${window.location.origin}/api/mcp` : "/api/mcp";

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
            <p className="text-[13px] text-bad">
              {x(
                "এই key আর কখনো দেখানো হবে না। এখনই কপি করে নিরাপদ জায়গায় রাখুন।",
                "This key will never be shown again. Copy it now and store it safely.",
              )}
            </p>
          </div>
        )}
      </Card>

      <Card className="p-0 overflow-hidden">
        {loading ? (
          <p className="p-4 text-[14px] text-muted">{x("লোড হচ্ছে…", "Loading…")}</p>
        ) : keys.length === 0 ? (
          <p className="p-4 text-[14px] text-muted">
            {x("এখনো কোনো key নেই।", "No keys yet.")}
          </p>
        ) : (
          <ul>
            {keys.map((k) => (
              <li
                key={k.id}
                className="flex items-center gap-2 min-h-12 px-3 border-b border-dashed border-line last:border-0 flex-wrap"
              >
                <Icon n="KeyRound" s={16} c="text-muted shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className={`text-[14px] font-medium truncate ${k.isEnabled ? "" : "text-muted"}`}>
                    {k.name}
                  </div>
                  <div className="text-[12px] text-muted truncate">
                    {k.keyPrefix}… ·{" "}
                    {k.lastUsedAt
                      ? `${x("শেষ ব্যবহার", "Last used")}: ${new Date(k.lastUsedAt).toLocaleDateString()}`
                      : x("কখনো ব্যবহার হয়নি", "Never used")}
                  </div>
                </div>
                <Switch on={k.isEnabled} onChange={() => void toggle(k)} />
                <button
                  type="button"
                  onClick={() => setConfirmDelete(k)}
                  aria-label={x("মুছে ফেলুন", "Delete")}
                  className="w-9 h-9 grid place-items-center rounded-[6px] hover:bg-surface2 cursor-pointer shrink-0"
                >
                  <Icon n="Trash2" s={16} c="text-bad" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {confirmDelete && !totpRetry && (
        <div className="fixed inset-0 z-50 grid place-items-center p-4">
          <button
            type="button"
            aria-label={x("বন্ধ", "Close")}
            onClick={() => setConfirmDelete(null)}
            className="absolute inset-0 bg-ink/45"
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

      {totpRetry && (
        <TotpConfirmModal
          onClose={() => setTotpRetry(null)}
          onVerified={() => {
            const retry = totpRetry;
            setTotpRetry(null);
            retry();
          }}
        />
      )}

      {toast && (
        <div className="fixed bottom-4 inset-x-0 z-50 flex justify-center pointer-events-none px-4">
          <div className="flex items-center gap-2 px-4 h-11 rounded-lg bg-ink text-bg shadow-lg text-[14px]">
            <Icon n="CircleCheck" s={18} />
            {toast}
          </div>
        </div>
      )}
    </div>
  );
}
