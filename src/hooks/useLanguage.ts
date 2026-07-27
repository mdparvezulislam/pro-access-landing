"use client";

import { useCallback, useSyncExternalStore } from "react";

import { useStore } from "@/store/useStore";

const subscribe = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

export type Language = "en" | "bn";

export function useLanguage() {
  const stored = useStore((s) => s?.language || "en");
  const hydrated = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot,
  );

  const lang: Language = hydrated ? ((stored as Language) || "en") : "en";

  const t = useCallback(
    (en?: string | null, bn?: string | null): string => {
      const primary = lang === "en" ? en : bn;
      return (primary ?? "").trim() || (lang === "en" ? bn : en) || "";
    },
    [lang],
  );

  return {
    lang,
    t,
    langAttr: { lang } as const,
    hydrated,
  };
}
