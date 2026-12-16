"use client";

// HatBodol — MCP key create/edit modal.
// Split out of McpKeysClient.tsx; behaviour unchanged.

import { num, useLang, useT2 } from "@/lib/i18n";
import { Btn, Modal } from "@/components/ui";
import type { McpScope } from "@/lib/mcp-scopes";
import { EXPIRY_OPTIONS, NAME_MAX } from "./mcp-keys-shared";
import ScopeSwitches from "./ScopeSwitches";

/**
 * The one create/edit dialog. Fixed header and footer, only the
 * body scrolls. Name first, permissions after, submit in the
 * footer after everything it submits.
 */
export default function McpKeyModal({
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
    <div className="overlay-enter fixed inset-0 z-50 grid place-items-center p-3 sm:p-4">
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
                {x("ক্যানসেল", "Cancel")}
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
