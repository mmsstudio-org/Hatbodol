"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { SessionProvider } from "next-auth/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { LangCtx, SetLangCtx, type Lang } from "@/lib/i18n";

export type Theme = "light" | "dark";

const ThemeCtx = createContext<{
  theme: Theme;
  setTheme: (t: Theme) => void;
}>({ theme: "light", setTheme: () => {} });

export const useTheme = () => useContext(ThemeCtx);

export function Providers({ children }: { children: ReactNode }) {
  // One QueryClient per browser session: created once in the state
  // initializer so it is never recreated on re-render.
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60 * 1000,
            gcTime: 5 * 60 * 1000,
            retry: 1,
          },
        },
      }),
  );
  const [lang, setLangState] = useState<Lang>("bn");
  const [theme, setTheme] = useState<Theme>(() => {
    if (typeof window === "undefined") return "light";
    const stored = window.localStorage.getItem("hb-theme");
    return stored === "dark" ? "dark" : "light";
  });

  // Read the persisted language once after mount. Persisting is handled in the
  // setter below so the mount pass cannot overwrite the stored value.
  useEffect(() => {
    const stored = window.localStorage.getItem("hb-lang");
    // Reading a persisted preference on mount is intentional here.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (stored === "en" || stored === "bn") setLangState(stored);
  }, []);

  const setLang = (l: Lang) => {
    setLangState(l);
    try {
      window.localStorage.setItem("hb-lang", l);
    } catch {
      /* ignore storage failures */
    }
  };

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem("hb-theme", theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  return (
    <QueryClientProvider client={queryClient}>
    <SessionProvider>
    <ThemeCtx.Provider value={{ theme, setTheme }}>
      <LangCtx.Provider value={lang}>
        <SetLangCtx.Provider value={setLang}>{children}</SetLangCtx.Provider>
      </LangCtx.Provider>
    </ThemeCtx.Provider>
    </SessionProvider>
    </QueryClientProvider>
  );
}