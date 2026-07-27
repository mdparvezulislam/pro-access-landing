"use client";

import { Crown, Menu, X } from "lucide-react";
import Link from "next/link";
import React, { useCallback, useEffect, useRef, useState } from "react";

import { CurrencyToggle } from "./CurrencyToggle";
import { useLanguage } from "@/hooks/useLanguage";
import { useStore } from "@/store/useStore";

/**
 * Site header.
 *
 * Fixes over the previous version:
 *  - The mobile drawer had no focus trap, no Escape handler and no body scroll
 *    lock, so keyboard focus walked straight out of the open panel into the
 *    page behind it and the page scrolled under the overlay.
 *  - Primary CTAs were `bg-amber-500 text-white`, which is 2.15:1 — a clear
 *    WCAG failure on the most important controls. Amber now carries ink-950
 *    text at 9.41:1.
 *  - The header condenses on scroll using a sentinel + IntersectionObserver
 *    rather than a scroll listener firing on every frame.
 */

const FOCUSABLE =
  'a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])';

interface NavItem {
  id?: string;
  labelEn?: string;
  labelBn?: string;
  url?: string;
  order?: number;
}

export const Header = ({ data }: { data?: unknown }) => {
  const { t, lang } = useLanguage();
  const setLanguage = useStore((s) => s.setLanguage);

  const settings = (data ?? {}) as Record<string, any>;
  const site = (settings.site ?? {}) as Record<string, string>;
  const navItems = (((settings.navbar ?? {}) as Record<string, unknown>)
    .items ?? []) as NavItem[];

  const [open, setOpen] = useState(false);
  const [condensed, setCondensed] = useState(false);

  const panelRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);

  const sortedNav = [...navItems].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const siteName = t(site.siteNameEn, site.siteNameBn) || "Pro Access";

  // --- Condense on scroll (sentinel, not a scroll listener) ---------------
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      ([entry]) => setCondensed(!entry.isIntersecting),
      { threshold: 1 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const close = useCallback(() => {
    setOpen(false);
    toggleRef.current?.focus();
  }, []);

  // --- Focus trap + Escape + body scroll lock ------------------------------
  useEffect(() => {
    if (!open) return;

    const previouslyFocused = document.activeElement as HTMLElement | null;
    const { overflow, paddingRight } = document.body.style;
    const scrollbar = window.innerWidth - document.documentElement.clientWidth;

    document.body.style.overflow = "hidden";
    if (scrollbar > 0) document.body.style.paddingRight = `${scrollbar}px`;

    const panel = panelRef.current;
    panel?.querySelector<HTMLElement>(FOCUSABLE)?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        close();
        return;
      }
      if (e.key !== "Tab" || !panel) return;

      const nodes = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
        (n) => n.offsetParent !== null,
      );
      if (nodes.length === 0) return;

      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      const active = document.activeElement;

      if (e.shiftKey && active === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = overflow;
      document.body.style.paddingRight = paddingRight;
      previouslyFocused?.focus?.();
    };
  }, [open, close]);

  return (
    <>
      <div ref={sentinelRef} aria-hidden="true" className="absolute top-0 h-px w-px" />

      <header
        lang={lang}
        className={`fixed inset-x-0 top-0 z-100 border-b transition-colors duration-(--dur-base) ${
          condensed
            ? "border-(--hairline) bg-ink-950/90 backdrop-blur-md"
            : "border-transparent bg-ink-950"
        }`}
      >
        <div className="shell flex h-16 items-center justify-between gap-4">
          <Link
            href="/"
            className="tap flex items-center gap-2.5 font-bold tracking-tight text-ink-50"
          >
            <span
              aria-hidden="true"
              className="grid size-8 shrink-0 place-items-center rounded-md bg-accent text-sm font-bold text-ink-950"
            >
              {siteName.charAt(0)}
            </span>
            <span className="truncate">{siteName}</span>
          </Link>

          <nav
            aria-label={t("Main", "প্রধান")}
            className="hidden items-center gap-1 lg:flex"
          >
            {sortedNav.map((item, i) => (
              <a
                key={item.id ?? i}
                href={item.url}
                className="tap inline-flex items-center rounded-md px-3 py-2 text-sm font-medium text-ink-200 transition-colors hover:text-ink-50"
              >
                {t(item.labelEn, item.labelBn)}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <div className="hidden sm:block">
              <CurrencyToggle />
            </div>

            <div
              role="group"
              aria-label={t("Language", "ভাষা")}
              className="hidden items-center rounded-md border border-(--hairline) p-0.5 sm:flex"
            >
              {(
                [
                  { code: "bn", label: "বাংলা" },
                  { code: "en", label: "EN" },
                ] as const
              ).map(({ code, label }) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLanguage(code)}
                  aria-pressed={lang === code}
                  className={`rounded-sm px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                    lang === code
                      ? "bg-accent text-ink-950"
                      : "text-ink-400 hover:text-ink-50"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <Link
              href="/#vip"
              className="tap hidden items-center gap-1.5 rounded-md bg-accent px-4 py-2.5 text-sm font-semibold text-ink-950 transition-colors hover:bg-accent-hover md:inline-flex"
            >
              <Crown aria-hidden="true" className="size-4" />
              {t("VIP access", "ভিআইপি")}
            </Link>

            <button
              ref={toggleRef}
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              aria-controls="mobile-menu"
              aria-label={open ? t("Close menu", "মেনু বন্ধ") : t("Open menu", "মেনু খুলুন")}
              className="tap grid place-items-center rounded-md text-ink-50 lg:hidden"
            >
              {open ? (
                <X aria-hidden="true" className="size-5" />
              ) : (
                <Menu aria-hidden="true" className="size-5" />
              )}
            </button>
          </div>
        </div>
      </header>

      {open ? (
        <>
          <div
            onClick={close}
            aria-hidden="true"
            className="fixed inset-0 z-110 bg-ink-950/80 lg:hidden"
          />
          <div
            id="mobile-menu"
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-label={t("Menu", "মেনু")}
            lang={lang}
            className="fixed inset-y-0 right-0 z-120 flex w-[min(20rem,85vw)] flex-col overflow-y-auto border-l border-(--hairline) bg-ink-900 p-5 lg:hidden"
          >
            <div className="mb-6 flex items-center justify-between">
              <span className="font-bold text-ink-50">{siteName}</span>
              <button
                type="button"
                onClick={close}
                aria-label={t("Close menu", "মেনু বন্ধ")}
                className="tap grid place-items-center rounded-md text-ink-200 hover:text-ink-50"
              >
                <X aria-hidden="true" className="size-5" />
              </button>
            </div>

            <Link
              href="/#vip"
              onClick={close}
              className="tap mb-4 flex items-center justify-center gap-2 rounded-md bg-accent px-4 py-3.5 text-sm font-semibold text-ink-950"
            >
              <Crown aria-hidden="true" className="size-4" />
              {t("VIP access", "ভিআইপি অ্যাক্সেস")}
            </Link>

            <nav aria-label={t("Main", "প্রধান")} className="flex flex-col">
              {sortedNav.map((item, i) => (
                <a
                  key={item.id ?? i}
                  href={item.url}
                  onClick={close}
                  className="tap flex items-center border-b border-(--hairline) py-3.5 text-sm font-medium text-ink-200 hover:text-ink-50"
                >
                  {t(item.labelEn, item.labelBn)}
                </a>
              ))}
              <Link
                href="/dashboard"
                onClick={close}
                className="tap flex items-center border-b border-(--hairline) py-3.5 text-sm font-medium text-ink-200 hover:text-ink-50"
              >
                {t("Member dashboard", "মেম্বার ড্যাশবোর্ড")}
              </Link>
            </nav>

            <div className="mt-auto flex flex-col gap-4 pt-6">
              <CurrencyToggle />
              <div
                role="group"
                aria-label={t("Language", "ভাষা")}
                className="flex rounded-md border border-(--hairline) p-0.5"
              >
                {(
                  [
                    { code: "bn", label: "বাংলা" },
                    { code: "en", label: "English" },
                  ] as const
                ).map(({ code, label }) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setLanguage(code)}
                    aria-pressed={lang === code}
                    className={`tap flex-1 rounded-sm px-3 py-2 text-xs font-semibold transition-colors ${
                      lang === code
                        ? "bg-accent text-ink-950"
                        : "text-ink-400 hover:text-ink-50"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </>
      ) : null}
    </>
  );
};

export default Header;
