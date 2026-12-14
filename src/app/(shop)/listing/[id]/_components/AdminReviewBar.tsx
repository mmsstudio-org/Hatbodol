// HatBodol — floating admin action bar on a listing detail page.
// Rendered only when the detail API says the viewer has the review
// and/or listings permission and is not the seller, so an admin who
// opens a product from Telegram, a report, or anywhere else can act
// right there:
//   REVIEW  -> Accept / Deny (admin.review)
//   ACTIVE  -> Hide / Delete (admin.listings)
//   HIDDEN  -> Reactivate / Delete (admin.listings)
//   SOLD    -> Revert sale to Active (admin.listings) + Delete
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
import { useT2 } from "@/lib/i18n";
import RevertSoldModal, {
  SoldRevertExpiredNote,
} from "@/components/listings/RevertSoldModal";

type ConfirmAction = "deny" | "hide" | "delete" | "reactivate";
type AdminBarStatus =
  | "active"
  | "rejected"
  | "hidden"
  | "deleted";

const STATUS_LABEL: Record<string, [string, string]> = {
  review: ["পর্যালোচনায় আছে", "Pending review"],
  active: ["সক্রিয় বিজ্ঞাপন", "Active listing"],
  reserved: ["রিজার্ভ করা বিজ্ঞাপন", "Reserved listing"],
  sold: ["বিক্রি হওয়া বিজ্ঞাপন", "Sold listing"],
  assumed_sold: ["বিক্রি ধরা বিজ্ঞাপন", "Assumed sold listing"],
  expired: ["মেয়াদ শেষ বিজ্ঞাপন", "Expired listing"],
  rejected: ["প্রত্যাখ্যাত বিজ্ঞাপন", "Rejected listing"],
  hidden: ["লুকানো বিজ্ঞাপন", "Hidden listing"],
};

export default function AdminReviewBar({
  listingId,
  title,
  status,
  canReview,
  canManage,
  soldMarkedByBuyer = false,
  soldRevertExpired = false,
  onStatusChange,
}: {
  listingId: string;
  title: string;
  status: string;
  canReview: boolean;
  canManage: boolean;
  soldMarkedByBuyer?: boolean;
  soldRevertExpired?: boolean;
  onStatusChange: (status: AdminBarStatus) => void;
}) {
  const x = useT2();
  const [busy, setBusy] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<ConfirmAction | null>(null);
  const [reason, setReason] = useState("");
  const [deleted, setDeleted] = useState(false);
  const [totpRetry, setTotpRetry] = useState<(() => void) | null>(null);
  const [totpTitle, setTotpTitle] = useState("");
  const [revertOpen, setRevertOpen] = useState(false);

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
        throw new Error(data?.error || x("কাজটি হয়নি", "Action failed"));
      }
      onOk();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : x("কাজটি হয়নি। আবার চেষ্টা করুন।", "Action failed. Try again."),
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
        toast.success(x("বিজ্ঞাপন অনুমোদিত হয়েছে", "Listing accepted"));
        onStatusChange("active");
      },
      x("অনুমোদনের আগে যাচাই করুন", "Verify before accepting"),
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
          toast.success(x("বিজ্ঞাপন প্রত্যাখ্যাত হয়েছে", "Listing denied"));
          onStatusChange("rejected");
        },
        x("প্রত্যাখ্যানের আগে যাচাই করুন", "Verify before denying"),
      );
    } else if (confirm === "hide") {
      void run(
        "hide",
        `/api/admin/listings/${listingId}`,
        { action: "hide" },
        () => {
          setConfirm(null);
          toast.success(x("বিজ্ঞাপন লুকানো হয়েছে", "Listing hidden"));
          onStatusChange("hidden");
        },
        x("লুকানোর আগে যাচাই করুন", "Verify before hiding"),
      );
    } else if (confirm === "reactivate") {
      void run(
        "reactivate",
        `/api/admin/listings/${listingId}`,
        { action: "unhide" },
        () => {
          setConfirm(null);
          toast.success(x("বিজ্ঞাপন আবার সক্রিয় হয়েছে", "Listing is active again"));
          onStatusChange("active");
        },
        x("আবার সক্রিয় করার আগে যাচাই করুন", "Verify before reactivating"),
      );
    } else {
      void run(
        "delete",
        `/api/admin/listings/${listingId}`,
        { action: "delete" },
        () => {
          setConfirm(null);
          setDeleted(true);
          toast.success(x("বিজ্ঞাপন মুছে দেওয়া হয়েছে", "Listing deleted"));
          onStatusChange("deleted");
        },
        x("মুছে দেওয়ার আগে যাচাই করুন", "Verify before deleting"),
      );
    }
  };

  const confirmCopy: Record<
    ConfirmAction,
    { title: string; body: string; button: string; danger: boolean }
  > = {
    deny: {
      title: x("এই বিজ্ঞাপন প্রত্যাখ্যান করবেন?", "Deny this listing?"),
      body: x("বিক্রেতাকে জানানো হবে। নিচে বিক্রেতার জন্য কারণ লিখতে পারেন।", "The seller will be notified. You can add a reason for the seller below."),
      button: busy === "deny" ? x("প্রত্যাখ্যান হচ্ছে…", "Denying...") : x("প্রত্যাখ্যান", "Deny"),
      danger: true,
    },
    hide: {
      title: x("এই বিজ্ঞাপন লুকাবেন?", "Hide this listing?"),
      body: x("এটি সঙ্গে সঙ্গে সবার তালিকা থেকে সরে যাবে। পরে এই পেজ বা অ্যাডমিন বিজ্ঞাপন থেকে আবার সক্রিয় করা যাবে।", "It will leave the public feed immediately. You can reactivate it later from this page or Admin Listings."),
      button: busy === "hide" ? x("লুকানো হচ্ছে…", "Hiding...") : x("বিজ্ঞাপন লুকান", "Hide listing"),
      danger: true,
    },
    reactivate: {
      title: x("এই বিজ্ঞাপন আবার সক্রিয় করবেন?", "Reactivate this listing?"),
      body: x("এটি আবার সবার জন্য সক্রিয় হবে।", "It will become public and active again."),
      button: busy === "reactivate" ? x("সক্রিয় হচ্ছে…", "Reactivating...") : x("আবার সক্রিয় করুন", "Reactivate"),
      danger: false,
    },
    delete: {
      title: x("এই বিজ্ঞাপন মুছে দেবেন?", "Delete this listing?"),
      body: x("মুছে দেওয়া বিজ্ঞাপন ফেরানো যাবে না। আপলোড করা ছবিও মুছে যাবে।", "A deleted listing cannot be restored. Its uploaded photos are removed too."),
      button: busy === "delete" ? x("মোছা হচ্ছে…", "Deleting...") : x("বিজ্ঞাপন মুছুন", "Delete listing"),
      danger: true,
    },
  };

  return (
    <>
      <div className="sticky bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-40 mt-6 lg:bottom-6">
        <div>
          <div className="flex items-center gap-3 rounded-xl border border-line bg-surface px-3 py-3 shadow-xl sm:px-4">
            <span className="hidden h-10 w-10 shrink-0 place-items-center rounded-full bg-warn-s text-warn sm:grid">
              <Icon n="ShieldCheck" s={20} />
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-[13px] font-bold tracking-wide text-muted">
                {x("অ্যাডমিন পদক্ষেপ", "Admin Actions")}
              </div>
              <div className="truncate text-[14px] font-semibold">
                {deleted
                  ? x("বিজ্ঞাপন মুছে দেওয়া হয়েছে", "Listing deleted")
                  : `${STATUS_LABEL[status] ? x(STATUS_LABEL[status][0], STATUS_LABEL[status][1]) : x("বিজ্ঞাপন", "Listing")}: ${title}`}
              </div>
              {status === "sold" && soldRevertExpired && (
                <SoldRevertExpiredNote />
              )}
            </div>
            {deleted ? (
              <Link
                href="/admin/listings"
                className="inline-flex h-10 shrink-0 items-center rounded-md bg-accent px-4 text-[14px] font-semibold text-accent-c"
              >
                {x("অ্যাডমিন বিজ্ঞাপন", "Admin Listings")}
              </Link>
            ) : (
              <div className="flex w-full flex-wrap justify-end gap-2 sm:w-auto sm:shrink-0">
                {status === "review" && canReview && (
                  <>
                    <Btn
                      v="danger"
                      icon="X"
                      st={busy ? "disabled" : "default"}
                      onClick={() => setConfirm("deny")}
                    >
                      {x("প্রত্যাখ্যান", "Deny")}
                    </Btn>
                    <Btn
                      icon="Check"
                      st={busy ? "disabled" : "default"}
                      onClick={accept}
                    >
                      {busy === "accept" ? x("অনুমোদন হচ্ছে…", "Accepting...") : x("অনুমোদন", "Accept")}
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
                    {x("লুকান", "Hide")}
                  </Btn>
                )}
                {status === "hidden" && canManage && (
                  <Btn
                    icon="RotateCcw"
                    st={busy ? "disabled" : "default"}
                    onClick={() => setConfirm("reactivate")}
                  >
                    {x("আবার সক্রিয় করুন", "Reactivate")}
                  </Btn>
                )}
                {status === "sold" && canManage && (
                  <Btn
                    v="secondary"
                    icon="RotateCcw"
                    st={busy || soldRevertExpired ? "disabled" : "default"}
                    onClick={() => setRevertOpen(true)}
                  >
                    {x("বিক্রি ফিরিয়ে Active", "Revert sale")}
                  </Btn>
                )}
                {status !== "review" && canManage && (
                  <Btn
                    v="danger"
                    icon="Trash2"
                    st={busy ? "disabled" : "default"}
                    onClick={() => setConfirm("delete")}
                  >
                    {x("মুছুন", "Delete")}
                  </Btn>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {revertOpen && (
        <RevertSoldModal
          title={title}
          buyerMarkedSold={soldMarkedByBuyer}
          acting={busy === "revert"}
          onClose={() => setRevertOpen(false)}
          onConfirm={(revertReason, blockBuyer) => {
            setBusy("revert");
            void fetch(`/api/listings/${listingId}/revert-sold`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ reason: revertReason, blockBuyer }),
            })
              .then(async (res) => {
                if (!res.ok) {
                  const data = (await res.json().catch(() => null)) as {
                    error?: string;
                  } | null;
                  throw new Error(
                    data?.error || x("কাজটি হয়নি", "Action failed"),
                  );
                }
                setRevertOpen(false);
                toast.success(
                  x("বিজ্ঞাপন আবার Active হয়েছে", "Listing is Active again"),
                );
                onStatusChange("active");
              })
              .catch((error: unknown) =>
                toast.error(
                  error instanceof Error
                    ? error.message
                    : x("কাজটি হয়নি। আবার চেষ্টা করুন।", "Action failed. Try again."),
                ),
              )
              .finally(() => setBusy(null));
          }}
        />
      )}

      {confirm && !totpRetry && (
        <div className="overlay-enter fixed inset-0 z-50 grid place-items-center p-4">
          <button
            type="button"
            aria-label={x("বন্ধ করুন", "Close")}
            onClick={() => setConfirm(null)}
            className="absolute inset-0 bg-black/50"
          />
          <div className="relative w-full sm:w-[440px]">
            <Modal
              onClose={() => setConfirm(null)}
              closeLabel={x("বন্ধ", "Close")}
              title={confirmCopy[confirm].title}
              w="sm:w-[440px]"
              foot={
                <>
                  <Btn
                    v="ghost"
                    st={busy ? "disabled" : "default"}
                    onClick={() => setConfirm(null)}
                  >
                    {x("বাতিল", "Cancel")}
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
                  placeholder={x("প্রত্যাখ্যানের কারণ (ঐচ্ছিক)", "Reason for denial (optional)")}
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
          title={totpTitle || x("চালিয়ে যেতে যাচাই করুন", "Verify to continue")}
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
