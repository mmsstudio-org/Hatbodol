// HatBodol — listings segment error boundary. A navigation or
// render failure on /listings shows the shared error page inside
// the shop shell instead of taking down the whole app.

"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import ErrorPage from "@/components/site/ErrorPage";
import { useLang } from "@/lib/i18n";

export default function ListingsError({
  error,
}: {
  error: Error & { digest?: string };
}) {
  const router = useRouter();
  const lang = useLang();
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <ErrorPage
      lang={lang}
      digest={error.digest}
      onBack={() => router.back()}
    />
  );
}
