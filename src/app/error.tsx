// HatBadal — app error boundary. Any unexpected runtime error
// in a page lands here instead of a blank screen or the default
// Next.js error page. Styled like the 404 page; go back and
// back to home, no reload button.

"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import ErrorPage from "@/components/site/ErrorPage";
import { useLang } from "@/lib/i18n";

export default function Error({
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
