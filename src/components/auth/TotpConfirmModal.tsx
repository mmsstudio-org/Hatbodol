// HatBodol — TOTP confirm modal for sensitive actions (Batch 2 Step 3).
// When a delete / destructive API answers 403 with needTwoFactor,
// the caller opens this modal instead of failing. A correct code
// marks the 15-minute TOTP window (POST /api/auth/totp/challenge),
// then onVerified retries the exact same request once. The caller
// keeps its own confirm state (target row, force checkbox, reason)
// while this modal is open, so nothing the user already chose is
// lost. No secret ever passes through here, only the 6-digit code.

"use client";

import TotpChallenge from "@/components/auth/TotpChallenge";
import { Btn } from "@/components/ui";
import { useT2 } from "@/lib/i18n";

/** True when a fetch Response is a 403 asking for a TOTP check.
 *  Uses res.clone() so the caller can still read the body itself. */
export async function responseNeedsTotp(res: Response): Promise<boolean> {
  if (res.status !== 403) return false;
  try {
    const data = (await res.clone().json()) as {
      needTwoFactor?: boolean;
    };
    return data?.needTwoFactor === true;
  } catch {
    return false;
  }
}

export default function TotpConfirmModal({
  onClose,
  onVerified,
  title,
}: {
  /** Close without retrying (the caller's confirm state stays, so
   *  the user can cancel or try the delete again). */
  onClose: () => void;
  /** Called after a correct code; the caller retries its request. */
  onVerified: () => void;
  /** Optional title override; defaults to the delete wording. */
  title?: string;
}) {
  const x = useT2();
  return (
    <div className="overlay-enter fixed inset-0 z-50 grid place-items-center p-4">
      <button
        type="button"
        aria-label={x("বন্ধ", "Close")}
        onClick={onClose}
        className="absolute inset-0 bg-black/50"
      />
      <div className="relative bg-surface border border-line rounded-lg shadow-xl p-5 grid gap-4 w-full sm:w-[440px] max-h-[calc(100dvh-2rem)] overflow-y-auto">
        <TotpChallenge
          title={
            title ??
            x("মুছে ফেলার আগে যাচাই করুন", "Verify before deleting")
          }
          onSuccess={onVerified}
        />
        <Btn v="secondary" onClick={onClose}>
          {x("বাতিল", "Cancel")}
        </Btn>
      </div>
    </div>
  );
}
