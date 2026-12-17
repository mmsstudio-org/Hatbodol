// HatBadal — homepage/footer copy, client side.
// Components receive the resolved copy (server: Site Settings over
// the defaults in src/lib/home-copy.ts) and read one language at a
// time through useHomeCopy. Digits follow the language: Bangla
// mode shows Bangla digits even when an admin typed Latin digits,
// English mode shows Latin digits.

"use client";

import { DEFAULT_HOME_COPY, type HomeCopy } from "@/lib/home-copy";
import { fix, num, useLang } from "@/lib/i18n";

export type { HomeCopy };

export function useHomeCopy(copy?: HomeCopy | null) {
  const lang = useLang();
  return (id: string): string => {
    const pair = copy?.[id] ?? DEFAULT_HOME_COPY[id] ?? [id, id];
    const text = lang === "bn" ? pair[0] : pair[1];
    return lang === "bn" ? num(text, "bn") : fix(text, "en");
  };
}
