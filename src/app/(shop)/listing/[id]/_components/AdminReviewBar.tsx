// HatBodol — floating admin action bar on a listing detail page.
// Rendered only when the detail API says the viewer has the review
// and/or listings permission and is not the seller, so an admin who
// opens a product from Telegram, a report, or anywhere else can act
// right there:
//   REVIEW  -> Accept / Deny (admin.review)
//   ACTIVE  -> Hide / Delete (admin.listings)
//   HIDDEN  -> Reactivate / Delete (admin.listings)
//   other   -> Delete (admin.listings)
// Every action uses the existing admin endpoints, so seller
// notification, audit log, Telegram channel posting and Telegram
// message update keep their normal side effects. Deny, Hide and
// Delete ask for confirmation first; Deny and Delete retry through
// the TOTP modal when the sensitive-action window has expired.

"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "react-toastify";
import TotpConfirmModal, {
  responseNeedsTotp,
} from "@/components/auth/TotpConfirmModal";
import { Btn, Icon, Modal } from "@/components/ui";

type ConfirmAction = "deny" | "hide" | "delete" | "reactivate";
type AdminBarStatus =
  | "active"
  | "rejected"
  | "hidden"
  | "deleted";

const STATUS_LABEL: Record<string, string> = {
  review: "Pending review",
  active: "Active listing",
  reserved: "Reserved listing",
  sold: "Sold listing",
  assumed_sold: "Assumed sold listing",
  expired: "Expired listing",
  rejected: "Rejected listing",
  hidden: "Hidden listing",
};

export default function AdminReviewBar({
  listingId,
  title,
  status,
  canReview,
  canManage,
  onStatusChange,
}: {
  listingId: string;
  title: string;
  status: string;
  canReview: boolean;
  canManage: boolean;
  onStatusChange: (status: AdminBarStatus) => void;
}) {
  const [busy, setBusy] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<ConfirmAction | null>(null);
  const [reason, setReason] = useState("");
  const [deleted, setDeleted] = useState(false);
  const [totpRetry, setTotpRetry] = useState<(() => void) | null>(null);
  const [totpTitle, setTotpTitle] = useState("Verify to continue");

  const run = async (
    key: string,
    url: string,
    body: Record<string, unknown>,
    onOk: () => void,
    totpLabel: string,
  ) => {
    setBusy(key);
    try {
      const res = await fetch(url, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (await responseNeedsTotp(res)) {
        setTotpTitle(totpLabel);
        setTotpRetry(() => () => void run(key, url, body, onOk, totpLabel));
        return;
      }
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(data?.error || "Action failed");
      }
      onOk();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Action failed. Try again.",
      );
    } finally {
      setBusy(null);
    }
  };

  const accept = () =>
    void run(
      "accept",
      `/api/admin/review/${listingId}`,
      { action: "approve" },
      () => {
        toast.success("Listing accepted");
        onStatusChange("active");
      },
      "Verify before accepting",
    );

  const doConfirm = () => {
    if (!confirm) return;
    if (confirm === "deny") {
      void run(
        "deny",
        `/api/admin/review/${listingId}`,
        { action: "reject", reason },
        () => {
          setConfirm(null);
          setReason("");
          toast.success("Listing denied");
          onStatusChange("rejected");
        },
        "Verify before denying",
      );
    } else if (confirm === "hide") {
      void run(
        "hide",
        `/api/admin/listings/${listingId}`,
        { action: "hide" },
        () => {
          setConfirm(null);
          toast.success("Listing hidden");
          onStatusChange("hidden");
        },
        "Verify before hiding",
      );
    } else if (confirm === "reactivate") {
      void run(
        "reactivate",
        `/api/admin/listings/${listingId}`,
        { action: "unhide" },
        () => {
          setConfirm(null);
          toast.success("Listing is active again");
          onStatusChange("active");
        },
        "Verify before reactivating",
      );
    } else {
      void run(
        "delete",
        `/api/admin/listings/${listingId}`,
        { action: "delete" },
        () => {
          setConfirm(null);
          setDeleted(true);
          toast.success("Listing deleted");
          onStatusChange("deleted");
        },
        "Verify before deleting",
      );
    }
  };

  const confirmCopy: Record<
    ConfirmAction,
    { title: string; body: string; button: string; danger: boolean }
  > = {
    deny: {
      title: "Deny this listing?",
      body: "The seller will be notified. You can add a reason for the seller below.",
      button: busy === "deny" ? "Denying..." : "Deny",
      danger: true,
    },
    hide: {
      title: "Hide this listing?",
      body: "It will leave the public feed immediately. You can reactivate it later from this page or Admin Listings.",
      button: busy === "hide" ? "Hiding..." : "Hide listing",
      danger: true,
    },
    reactivate: {
      title: "Reactivate this listing?",
      body: "It will become public and active again.",
      button: busy === "reactivate" ? "Reactivating..." : "Reactivate",
      danger: false,
    },
    delete: {
      title: "Delete this listing?",
      body: "A deleted listing cannot be restored. Its uploaded photos are removed too.",
      button: busy === "delete" ? "Deleting..." : "Delete listing",
      danger: true,
    },
  };

  return (
    <>
      <div className="fixed inset-x-0 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-40 px-3 pointer-events-none lg:bottom-6 lg:px-0">
        <div className="container mx-auto pointer-events-auto">
          <div className="flex items-center gap-3 rounded-xl border border-line bg-surface px-3 py-3 shadow-xl sm:px-4">
            <span className="hidden h-10 w-10 shrink-0 place-items-center rounded-full bg-warn-s text-warn sm:grid">
              <Icon n="ShieldCheck" s={20} />
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-[13px] font-bold uppercase tracking-wide text-muted">
                Admin Actions
              </div>
              <div className="truncate text-[14px] font-semibold">
                {deleted
                  ? "Listing deleted"
                  : `${STATUS_LABEL[status] ?? "Listing"}: ${title}`}
              </div>
            </div>
            {deleted ? (
              <Link
                href="/admin/listings"
                className="inline-flex h-10 shrink-0 items-center rounded-md bg-accent px-4 text-[14px] font-semibold text-accent-c"
              >
                Admin Listings
              </Link>
            ) : (
              <div className="flex shrink-0 flex-wrap justify-end gap-2">
                {status === "review" && canReview && (
                  <>
                    <Btn
                      v="danger"
                      icon="X"
                      st={busy ? "disabled" : "default"}
                      onClick={() => setConfirm("deny")}
                    >
                      Deny
                    </Btn>
                    <Btn
                      icon="Check"
                      st={busy ? "disabled" : "default"}
                      onClick={accept}
                    >
                      {busy === "accept" ? "Accepting..." : "Accept"}
                    </Btn>
                  </>
                )}
                {status === "active" && canManage && (
                  <Btn
                    v="secondary"
                    icon="EyeOff"
                    st={busy ? "disabled" : "default"}
                    onClick={() => setConfirm("hide")}
                  >
                    Hide
                  </Btn>
                )}
                {status === "hidden" && canManage && (
                  <Btn
                    icon="RotateCcw"
                    st={busy ? "disabled" : "default"}
                    onClick={() => setConfirm("reactivate")}
                  >
                    Reactivate
                  </Btn>
                )}
                {status !== "review" && canManage && (
                  <Btn
                    v="danger"
                    icon="Trash2"
                    st={busy ? "disabled" : "default"}
                    onClick={() => setConfirm("delete")}
                  >
                    Delete
                  </Btn>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {confirm && !totpRetry && (
        <div className="fixed inset-0 z-50 grid place-items-center p-4">
          <button
            type="button"
            aria-label="Close"
            onClick={() => setConfirm(null)}
            className="absolute inset-0 bg-ink/45"
          />
          <div className="relative w-full sm:w-[440px]">
            <Modal
              title={confirmCopy[confirm].title}
              w="sm:w-[440px]"
              foot={
                <>
                  <Btn
                    v="ghost"
                    st={busy ? "disabled" : "default"}
                    onClick={() => setConfirm(null)}
                  >
                    Cancel
                  </Btn>
                  <Btn
                    v={confirmCopy[confirm].danger ? "danger" : "primary"}
                    st={busy ? "disabled" : "default"}
                    onClick={doConfirm}
                  >
                    {confirmCopy[confirm].button}
                  </Btn>
                </>
              }
            >
              <p className="text-[14px] text-muted">
                {confirmCopy[confirm].body}
              </p>
              {confirm === "deny" && (
                <textarea
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  placeholder="Reason for denial (optional)"
                  rows={3}
                  maxLength={500}
                  className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-[14px] outline-none focus:border-accent"
                />
              )}
            </Modal>
          </div>
        </div>
      )}

      {totpRetry && (
        <TotpConfirmModal
          title={totpTitle}
          onClose={() => setTotpRetry(null)}
          onVerified={() => {
            const retry = totpRetry;
            setTotpRetry(null);
            retry();
          }}
        />
      )}
    </>
  );
}
