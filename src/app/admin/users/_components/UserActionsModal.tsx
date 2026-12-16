// HatBodol — single Actions modal for one admin user row.
// Everything doable for a user lives here instead of scattered
// buttons: public profile, listings, warn, suspend with a
// required reason, restore, suspension-note edit, penalty
// history, phone verify/remove, role change and admin profile
// edit (name/area, bypassing the user cooldowns).

"use client";

import { useModalA11y } from "@/components/ui/use-modal-a11y";
import { formatLocation } from "@/lib/location-display";
import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { apiGet } from "@/lib/api";
import { useT2, useLang, num } from "@/lib/i18n";
import {
  Avatar,
  Badge,
  Btn,
  Icon,
  Modal,
  NativeSelect,
  PhoneVerifiedBadge,
  SellerTrustBadge,
  SkeletonModalList,
} from "@/components/ui";

export interface AdminUserRow {
  id: string;
  name: string;
  googleName: string | null;
  displayName: string | null;
  image: string | null;
  email: string | null;
  phone: string | null;
  phoneVerified: boolean;
  totpEnabled: boolean;
  role: string;
  isEnvSuperAdmin?: boolean;
  confirmedDeals: number;
  trusted: boolean;
  suspended: boolean;
  suspendedReason: string | null;
  suspendedAt: string | null;
  areaId: string | null;
  soldCount: number;
  createdAt: string;
  areaBn: string | null;
  areaEn: string | null;
  upazilaBn: string | null;
  upazilaEn: string | null;
  districtBn: string | null;
  districtEn: string | null;
  postsCount: number;
  proposalsCount: number;
}

interface PenaltyRow {
  id: string;
  action: string;
  note: string | null;
  previousNote: string | null;
  createdAt: string;
  actorName: string | null;
}

const ROLE_LABELS: Record<string, [string, string]> = {
  USER: ["ব্যবহারকারী", "User"],
  ADMIN: ["অ্যাডমিন", "Admin"],
  SUPER_ADMIN: ["সুপার অ্যাডমিন", "Super Admin"],
};

const PENALTY_LABELS: Record<string, [string, string]> = {
  SUSPEND: ["বন্ধ করা হয়েছে", "Suspended"],
  UNSUSPEND: ["আবার চালু করা হয়েছে", "Restored"],
  WARN: ["সতর্কবার্তা", "Warning"],
  NOTE_EDIT: ["নোট বদলানো হয়েছে", "Note edited"],
};

export default function UserActionsModal({
  user,
  isSelf,
  isSuperAdmin,
  busy,
  onClose,
  onPatch,
  onPhoneAction,
  onReset2fa,
  onViewPosts,
}: {
  user: AdminUserRow;
  isSelf: boolean;
  isSuperAdmin: boolean;
  busy: boolean;
  onClose: () => void;
  onPatch: (body: Record<string, unknown>, okMsg: string) => void;
  onPhoneAction: (method: "PATCH" | "DELETE") => void;
  onReset2fa: () => void;
  onViewPosts: () => void;
}) {
  const { ref, onKeyDown } = useModalA11y(onClose);
  const x = useT2();
  const lang = useLang();
  const [reason, setReason] = useState("");
  const [editName, setEditName] = useState(user.displayName ?? "");
  const [editAreaId, setEditAreaId] = useState(user.areaId ?? "");
  const [confirmRemovePhone, setConfirmRemovePhone] = useState(false);
  const [confirmReset2fa, setConfirmReset2fa] = useState(false);

  const { data: historyData, isPending: historyLoading } = useQuery({
    queryKey: ["admin", "users", user.id, "history"],
    queryFn: () =>
      apiGet<{ history: PenaltyRow[] }>(`/api/admin/users/${user.id}`),
  });
  const history = historyData?.history ?? [];

  const { data: areasData } = useQuery({
    queryKey: ["areas"],
    queryFn: () =>
      apiGet<{
        areas: { id: string; nameBn: string; nameEn: string }[];
      }>("/api/areas").then((d) => (Array.isArray(d?.areas) ? d.areas : [])),
  });
  const areas = Array.isArray(areasData) ? areasData : [];

  const joined = new Date(user.createdAt).toLocaleDateString(
    lang === "bn" ? "bn-BD" : "en-GB",
    { day: "numeric", month: "short", year: "numeric" },
  );
  const reasonOk = reason.trim().length >= 3;

  return (
    <div
      ref={ref}
      role="dialog"
      aria-modal="true"
      onKeyDown={onKeyDown}
      className="overlay-enter fixed inset-0 z-50 flex items-end md:items-center justify-center"
    >
      <button
        type="button"
        aria-label={x("বন্ধ", "Close")}
        onClick={onClose}
        className="absolute inset-0 bg-black/50"
      />
      <div className="relative w-full md:w-[38rem] p-0 md:p-4">
        <Modal
          title={user.name}
          sub={user.email ?? undefined}
          w="w-full"
          onClose={onClose}
          closeLabel={x("বন্ধ", "Close")}
        >
          <div className="flex items-center gap-3 flex-wrap">
            <Avatar n={user.name} img={user.image} s={48} />
            <div className="grid gap-1 min-w-0">
              <span className="flex gap-1.5 flex-wrap">
                <Badge t="mute">
                  {x(
                    ROLE_LABELS[user.role]?.[0] ?? user.role,
                    ROLE_LABELS[user.role]?.[1] ?? user.role,
                  )}
                </Badge>
                <SellerTrustBadge trusted={user.trusted} />
                <PhoneVerifiedBadge
                  verified={user.phoneVerified}
                  showUnverified={Boolean(user.phone)}
                />
                {user.suspended && (
                  <Badge t="bad">{x("বন্ধ", "Suspended")}</Badge>
                )}
                {isSelf && <Badge t="acc">{x("আপনি", "You")}</Badge>}
              </span>
              <span className="text-[12px] text-muted">
                {user.googleName && user.displayName
                  ? `${x("গুগল নাম", "Google name")}: ${user.googleName} · `
                  : ""}
                {user.areaBn ? `${formatLocation({ areaBn: user.areaBn, areaEn: user.areaEn ?? user.areaBn, upazilaBn: user.upazilaBn ?? null, upazilaEn: user.upazilaEn ?? null, districtBn: user.districtBn ?? null, districtEn: user.districtEn ?? null }, lang, true)} · ` : ""}
                {x(`যোগ দিয়েছেন ${joined}`, `Joined ${joined}`)}
              </span>
              <span className="text-[12px] text-muted tabular-nums">
                {num(user.postsCount, lang)} {x("লিস্টিং", "listings")} ·{" "}
                {num(user.soldCount, lang)} {x("বিক্রি", "sold")} ·{" "}
                {num(user.proposalsCount, lang)} {x("প্রস্তাব", "proposals")} ·{" "}
                {num(user.confirmedDeals, lang)}{" "}
                {x("নিশ্চিত লেনদেন", "confirmed deals")}
              </span>
            </div>
          </div>

          {user.suspended && user.suspendedReason && (
            <p className="rounded-lg border border-bad-b bg-bad-s p-3 text-[13px]">
              <b>{x("বন্ধের কারণ: ", "Suspension note: ")}</b>
              {user.suspendedReason}
            </p>
          )}

          <div className="flex gap-2 flex-wrap">
            <Link
              href={`/user/${user.id}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 h-10 px-3 rounded-[6px] border border-line text-[14px] font-semibold hover:bg-surface2"
            >
              <Icon n="User" s={16} />
              {x("পাবলিক প্রোফাইল", "Public profile")}
            </Link>
            <Btn
              size="sm"
              v="secondary"
              st={user.postsCount === 0 ? "disabled" : "default"}
              onClick={onViewPosts}
            >
              {x(
                `লিস্টিং দেখুন (${num(user.postsCount, lang)})`,
                `View listings (${user.postsCount})`,
              )}
            </Btn>
          </div>

          {/* Penalty actions with a required note */}
          <section className="grid gap-2 border-t border-dashed border-line pt-3">
            <h4 className="font-bold text-[14px]">
              {x("সতর্কবার্তা ও বন্ধ", "Warning and suspension")}
            </h4>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              maxLength={500}
              rows={2}
              placeholder={x(
                "কারণ লিখুন। ব্যবহারকারী এই নোটটি দেখতে পাবেন।",
                "Write the reason. The user will see this note.",
              )}
              className="w-full px-3 py-2 rounded-lg bg-surface border border-line outline-none text-[14px] focus:border-accent resize-y"
            />
            <div className="flex gap-2 flex-wrap">
              <Btn
                size="sm"
                v="secondary"
                st={!reasonOk || busy ? "disabled" : "default"}
                onClick={() =>
                  onPatch(
                    { action: "warn", reason: reason.trim() },
                    x("সতর্কবার্তা পাঠানো হয়েছে", "Warning sent"),
                  )
                }
              >
                {x("সতর্ক করুন", "Warn")}
              </Btn>
              {user.suspended ? (
                <>
                  <Btn
                    size="sm"
                    v="secondary"
                    st={!reasonOk || busy ? "disabled" : "default"}
                    onClick={() =>
                      onPatch(
                        { action: "note_edit", reason: reason.trim() },
                        x("নোট হালনাগাদ হয়েছে", "Note updated"),
                      )
                    }
                  >
                    {x("নোট বদলান", "Edit note")}
                  </Btn>
                  <Btn
                    size="sm"
                    v="primary"
                    st={busy ? "disabled" : "default"}
                    onClick={() =>
                      onPatch(
                        { action: "restore", note: reason.trim() || undefined },
                        x("অ্যাকাউন্ট আবার চালু হয়েছে", "Account restored"),
                      )
                    }
                  >
                    {x("আবার চালু করুন", "Restore account")}
                  </Btn>
                </>
              ) : (
                <Btn
                  size="sm"
                  v="danger"
                  st={!reasonOk || busy || isSelf || user.isEnvSuperAdmin ? "disabled" : "default"}
                  onClick={() =>
                    onPatch(
                      { action: "suspend", reason: reason.trim() },
                      x("অ্যাকাউন্ট বন্ধ করা হয়েছে", "Account suspended"),
                    )
                  }
                >
                  {user.isEnvSuperAdmin
                    ? x("বন্ধ করা যাবে না", "Cannot be suspended")
                    : isSelf
                      ? x("নিজেকে বন্ধ করা যাবে না", "Cannot suspend yourself")
                      : x("বন্ধ করুন", "Suspend")}
                </Btn>
              )}
            </div>
            {!reasonOk && (
              <p className="text-[12px] text-muted">
                {x(
                  "সতর্কবার্তা, বন্ধ ও নোট বদলের জন্য কারণ লেখা বাধ্যতামূলক।",
                  "A reason is required to warn, suspend or edit the note.",
                )}
              </p>
            )}
          </section>

          {/* Penalty history, append-only */}
          <section className="grid gap-2 border-t border-dashed border-line pt-3">
            <h4 className="font-bold text-[14px]">
              {x("শাস্তির ইতিহাস", "Penalty history")}
            </h4>
            {historyLoading ? (
              <SkeletonModalList
                rows={2}
                label={x("ইতিহাস লোড হচ্ছে", "Loading history")}
              />
            ) : history.length === 0 ? (
              <p className="text-[13px] text-muted">
                {x("কোনো ইতিহাস নেই।", "No history yet.")}
              </p>
            ) : (
              <ul className="grid gap-2">
                {history.map((h) => (
                  <li
                    key={h.id}
                    className="rounded-lg bg-surface2 p-3 text-[13px] grid gap-0.5"
                  >
                    <span className="flex flex-wrap gap-x-2 items-baseline">
                      <b>
                        {x(
                          PENALTY_LABELS[h.action]?.[0] ?? h.action,
                          PENALTY_LABELS[h.action]?.[1] ?? h.action,
                        )}
                      </b>
                      <span className="text-muted text-[12px]">
                        {new Date(h.createdAt).toLocaleString(
                          lang === "bn" ? "bn-BD" : "en-GB",
                        )}
                        {h.actorName ? ` · ${h.actorName}` : ""}
                      </span>
                    </span>
                    {h.note && <span>{h.note}</span>}
                    {h.previousNote && (
                      <span className="text-muted">
                        {x("আগের নোট: ", "Previous note: ")}
                        {h.previousNote}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Phone + role, Super Admin only */}
          {isSuperAdmin && (
            <section className="grid gap-2 border-t border-dashed border-line pt-3">
              <h4 className="font-bold text-[14px]">
                {x("ফোন ও ভূমিকা", "Phone and role")}
              </h4>
              <p className="text-[13px] text-muted">
                {user.phone
                  ? `${user.phone} · ${
                      user.phoneVerified
                        ? x("যাচাইকৃত", "verified")
                        : x("যাচাই হয়নি", "unverified")
                    }`
                  : x("ফোন নম্বর নেই।", "No phone number.")}
              </p>
              <div className="flex gap-2 flex-wrap items-center">
                {user.phone && !user.phoneVerified && (
                  <Btn
                    size="sm"
                    v="secondary"
                    st={busy ? "disabled" : "default"}
                    onClick={() => onPhoneAction("PATCH")}
                  >
                    {x("ফোন যাচাই করুন", "Mark phone verified")}
                  </Btn>
                )}
                {user.phone &&
                  (confirmRemovePhone ? (
                    <>
                      <Btn
                        size="sm"
                        v="danger"
                        st={busy ? "disabled" : "default"}
                        onClick={() => onPhoneAction("DELETE")}
                      >
                        {x("নিশ্চিত, ফোন সরান", "Confirm remove phone")}
                      </Btn>
                      <Btn
                        size="sm"
                        v="ghost"
                        onClick={() => setConfirmRemovePhone(false)}
                      >
                        {x("ক্যানসেল", "Cancel")}
                      </Btn>
                    </>
                  ) : (
                    <Btn
                      size="sm"
                      v="danger"
                      st={busy ? "disabled" : "default"}
                      onClick={() => setConfirmRemovePhone(true)}
                    >
                      {x("ফোন সরান", "Remove phone")}
                    </Btn>
                  ))}
                {user.totpEnabled && !isSelf && !user.isEnvSuperAdmin &&
                  (confirmReset2fa ? (
                    <>
                      <Btn size="sm" v="danger" st={busy ? "disabled" : "default"}
                        onClick={() => { setConfirmReset2fa(false); onReset2fa(); }}>
                        {x("নিশ্চিত, 2FA রিসেট করুন", "Confirm reset 2FA")}
                      </Btn>
                      <Btn size="sm" v="ghost" onClick={() => setConfirmReset2fa(false)}>
                        {x("ক্যানসেল", "Cancel")}
                      </Btn>
                    </>
                  ) : (
                    <Btn size="sm" v="danger" st={busy ? "disabled" : "default"}
                      onClick={() => setConfirmReset2fa(true)}>
                      {x("2FA রিসেট করুন", "Reset 2FA")}
                    </Btn>
                  ))}
                <NativeSelect
                  value={user.role}
                  disabled={isSelf || busy || user.isEnvSuperAdmin}
                  onChange={(v) =>
                    onPatch(
                      { action: "role", role: v },
                      x("ভূমিকা বদলানো হয়েছে", "Role changed"),
                    )
                  }
                  ariaLabel={x("ভূমিকা", "Role")}
                  options={(["USER", "ADMIN", "SUPER_ADMIN"] as const).map(
                    (r) => ({
                      value: r,
                      label: x(ROLE_LABELS[r][0], ROLE_LABELS[r][1]),
                    }),
                  )}
                />
              </div>
              {(isSelf || user.isEnvSuperAdmin) && (
                <p className="text-[12px] text-muted">
                  {user.isEnvSuperAdmin
                    ? x(
                        "এই সুপার অ্যাডমিন সার্ভার কনফিগারেশনে ঠিক করা, তাকে নামানো বা বন্ধ করা যাবে না।",
                        "This Super Admin is fixed in server configuration and cannot be demoted or suspended.",
                      )
                    : x(
                        "নিজের ভূমিকা নিজে বদলানো যায় না। শেষ সুপার অ্যাডমিনকে নামানো বা বন্ধ করা যায় না।",
                        "You cannot change your own role. The last Super Admin cannot be demoted or suspended.",
                      )}
                </p>
              )}
            </section>
          )}

          {/* Admin profile edit, bypasses cooldowns */}
          <section className="grid gap-2 border-t border-dashed border-line pt-3">
            <h4 className="font-bold text-[14px]">
              {x("নাম ও এলাকা বদলান (অ্যাডমিন)", "Edit name and area (admin)")}
            </h4>
            <p className="text-[12px] text-muted">
              {x(
                "অ্যাডমিনের বদলে ব্যবহারকারীর অপেক্ষার সময় প্রযোজ্য হয় না। নাম খালি রাখলে গুগল নাম দেখাবে।",
                "Admin edits bypass the user's change cooldown. An empty name shows the Google name.",
              )}
            </p>
            <div className="grid sm:grid-cols-2 gap-2">
              <input
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                maxLength={60}
                placeholder={x("দেখানো নাম", "Display name")}
                className="h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[14px] focus:border-accent"
              />
              <NativeSelect
                value={editAreaId}
                onChange={setEditAreaId}
                ariaLabel={x("এলাকা", "Area")}
                options={[
                  { value: "", label: x("এলাকা নেই", "No area") },
                  ...areas.map((a) => ({
                    value: a.id,
                    label: x(a.nameBn, a.nameEn),
                  })),
                ]}
              />
            </div>
            <div>
              <Btn
                size="sm"
                v="secondary"
                st={busy ? "disabled" : "default"}
                onClick={() =>
                  onPatch(
                    {
                      action: "edit_profile",
                      displayName: editName.trim() || null,
                      areaId: editAreaId || null,
                    },
                    x("প্রোফাইল হালনাগাদ হয়েছে", "Profile updated"),
                  )
                }
              >
                {x("সংরক্ষণ করুন", "Save profile")}
              </Btn>
            </div>
          </section>
        </Modal>
      </div>
    </div>
  );
}
