// HatBadal — global error boundary for failures in the root
// layout itself. It replaces the root layout, so it renders its
// own html/body, imports the global styles, and applies the
// saved app theme and language itself. Go back and back to
// home; no reload button.

"use client";

import { useEffect, useState } from "react";
import "./globals.css";
import ErrorPage from "@/components/site/ErrorPage";

export default function GlobalError({
  error,
}: {
  error: Error & { digest?: string };
}) {
  const [lang, setLang] = useState<"bn" | "en">("bn");
  useEffect(() => {
    console.error(error);
    try {
      const theme = window.localStorage.getItem("hb-theme");
      if (theme === "dark" || theme === "gray" || theme === "light") {
        document.documentElement.dataset.theme = theme;
      }
      const stored = window.localStorage.getItem("hb-lang");
      // Reading a persisted preference on mount is intentional.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (stored === "en" || stored === "bn") setLang(stored);
    } catch {
      /* storage unavailable; BN + default theme stay */
    }
  }, [error]);
  return (
    <html lang={lang}>
      <body>
        <title>
          {lang === "bn"
            ? "কিছু একটা ভুল হয়েছে · হাতবদল"
            : "Something went wrong · HatBadal"}
        </title>
        <ErrorPage
          lang={lang}
          digest={error.digest}
          plainLogo
          onBack={() => window.history.back()}
        />
      </body>
    </html>
  );
}
