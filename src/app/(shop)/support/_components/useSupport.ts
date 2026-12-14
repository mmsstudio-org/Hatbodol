// HatBodol — support page data/actions hook.

"use client";

import { toast } from "react-toastify";
import { useEffect, useRef, useState } from "react";
import { useSession } from "next-auth/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiSend } from "@/lib/api";
import { useT2, useLang } from "@/lib/i18n";
import { isValidTiptapDoc } from "@/lib/blog";
import { trackEvent } from "@/lib/analytics";
import type { DonorsResponse, SupportInfo } from "./support-shared";

export function useSupport() {
  const x = useT2();
  const lang = useLang();
  const queryClient = useQueryClient();
  const { data: session, status: sessionStatus } = useSession();
  const {
    data: info,
    isPending: infoLoading,
    isError: infoError,
    refetch: refetchInfo,
  } = useQuery({
    queryKey: ["support-info"],
    queryFn: () => apiGet<SupportInfo>("/api/support-info"),
  });
  const {
    data: donorsData,
    isFetching: loadingDonors,
    isError: donorsError,
    refetch: refetchDonors,
  } = useQuery({
    queryKey: ["donors"],
    queryFn: () => apiGet<DonorsResponse>("/api/donations"),
  });
  const donors = donorsData?.donors ?? [];

  const [trxId, setTrxId] = useState("");
  const [amount, setAmount] = useState("");
  const [shareName, setShareName] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const supportViewFired = useRef(false);
  useEffect(() => {
    if (supportViewFired.current) return;
    supportViewFired.current = true;
    trackEvent("support_view", { page_path: "/support" });
  }, []);

  const copyNumber = (label: string, value: string) => {
    const done = () => {
      setCopied(label);
      setTimeout(() => setCopied((c) => (c === label ? null : c)), 2000);
    };
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(value).then(done, done);
    } else {
      done();
    }
  };

  // The name saved and shown is the account name, never free text.
  const accountName =
    (session?.user as { firstName?: string | null } | undefined)
      ?.firstName ||
    session?.user?.name ||
    null;
  const loginRequired = shareName && sessionStatus === "unauthenticated";
  const verificationAvailable =
    info?.paymentVerificationAvailable === true;

  const verifyMutation = useMutation({
    mutationFn: (body: { trxId: string; amount: number; shareName: boolean }) =>
      apiSend("/api/donations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }),
    onSuccess: (_data, variables) => {
      trackEvent("donation_verified", {
        value: variables.amount,
        currency: "BDT",
        share_name: variables.shareName,
      });
      setTrxId("");
      setAmount("");
      setShareName(true);
      toast.success(
        x(
          "ধন্যবাদ! আপনার অনুদান তালিকায় যোগ হয়েছে।",
          "Thank you! Your donation has been added to the list.",
        ),
      );
      void queryClient.invalidateQueries({ queryKey: ["donors"] });
    },
    onError: (e) => {
      setError(
        e.message || x("জমা হয়নি। আবার চেষ্টা করুন।", "Could not submit. Try again."),
      );
    },
  });
  const submitting = verifyMutation.isPending;

  const verify = () => {
    setError(null);
    if (!verificationAvailable) {
      setError(
        x(
          "এই মুহূর্তে অনলাইন ভেরিফিকেশন সম্পন্ন করা যাচ্ছে না। কিছুক্ষণ পরে আবার চেষ্টা করুন।",
          "Online verification could not be completed right now. Please try again after a while.",
        ),
      );
      return;
    }
    const cleanTrxId = trxId.replace(/\s+/g, "").toUpperCase();
    if (cleanTrxId.length < 6) {
      setError(
        x(
          "TrxID দিন (কমপক্ষে ৬ অক্ষর)।",
          "Enter the TrxID (at least 6 characters).",
        ),
      );
      return;
    }
    const parsedAmount = Number(amount);
    if (
      !Number.isInteger(parsedAmount) ||
      parsedAmount <= 0 ||
      parsedAmount > 1_000_000
    ) {
      setError(
        x(
          "কত টাকা পাঠিয়েছেন তা দিন। পরিমাণ ধনাত্মক সংখ্যা হতে হবে।",
          "Enter how much you paid. The amount must be a positive number.",
        ),
      );
      return;
    }
    if (shareName && !session?.user?.id) {
      setError(
        x(
          "নাম জানাতে চাইলে প্রথমে লগইন করুন।",
          "Please sign in first if you want to share your name.",
        ),
      );
      return;
    }
    verifyMutation.mutate({
      trxId: cleanTrxId,
      amount: parsedAmount,
      shareName,
    });
  };

  const when = (iso: string) =>
    new Date(iso).toLocaleDateString(lang === "bn" ? "bn-BD" : "en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });

  const paymentText = info
    ? lang === "bn"
      ? info.paymentBn ?? info.paymentEn
      : info.paymentEn ?? info.paymentBn
    : null;
  // The instructions are stored as Tiptap JSON (rich text).
  const paymentDoc = (() => {
    if (!paymentText) return null;
    try {
      const parsed: unknown = JSON.parse(paymentText);
      return isValidTiptapDoc(parsed) ? parsed : null;
    } catch {
      return null;
    }
  })();
  const methods = info?.methods ?? [];
  const verifyNote = info
    ? lang === "bn"
      ? info.verifyNoteBn ?? info.verifyNoteEn
      : info.verifyNoteEn ?? info.verifyNoteBn
    : null;

  return {
    x, lang, session, infoLoading, infoError, refetchInfo,
    donors, loadingDonors, donorsError, refetchDonors,
    trxId, setTrxId, amount, setAmount, shareName, setShareName,
    error, copied, copyNumber, accountName, loginRequired,
    verificationAvailable, submitting, verify, when,
    paymentText, paymentDoc, methods, verifyNote,
  };
}
