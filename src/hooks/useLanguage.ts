"use client";

import { useCallback, useSyncExternalStore } from "react";

import { useStore } from "@/store/useStore";

/**
 * Bilingual text access for the marketing surface.
 *
 * The language preference is persisted to localStorage by zustand, so the
 * server always renders `en` while a returning Bengali visitor's client would
 * immediately want `bn`. Reading the store directly during the first client
 * render therefore produces a hydration mismatch.
 *
 * `useSyncExternalStore` gives us a hydration-safe flag with no state-in-effect:
 * the server snapshot is `false`, the client snapshot is `true`, and React
 * swaps them at exactly the right moment.
 *
 * Callers should spread `langAttr` onto whichever element wraps the translated
 * text, so Bengali blocks inside an `<html lang="en">` document are announced
 * correctly and pick up the Bengali line-height rules from globals.css.
 */

const subscribe = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

export type Language = "en" | "bn";

export function useLanguage() {
  const stored = useStore((s) => s.language);
  const hydrated = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot,
  );

  const lang: Language = hydrated ? (stored as Language) : "en";

  const t = useCallback(
    (en?: string | null, bn?: string | null): string => {
      const primary = lang === "en" ? en : bn;
      // Fall back to the other language rather than rendering an empty node:
      // partially-translated CMS content is common and a blank heading is worse
      // than an untranslated one.
      return (primary ?? "").trim() || (lang === "en" ? bn : en) || "";
    },
    [lang],
  );

  return {
    lang,
    t,
    /** Spread onto the element wrapping translated text. */
    langAttr: { lang } as const,
    /** True once the persisted preference has been applied. */
    hydrated,
  };
}
