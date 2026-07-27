"use client";

import { ArrowRight, X } from "lucide-react";
import React, { useState } from "react";

import CountdownTimer from "./CountdownTimer";
import { useLanguage } from "@/hooks/useLanguage";

/**
 * Sticky flash offer.
 *
 * Sits above the mobile BottomBar rather than on top of it — the previous
 * version pinned itself to `bottom-0` at z-150 while BottomBar occupies the
 * same edge at z-140, so it covered the primary navigation on every phone.
 *
 * The `mounted` gate is gone: the countdown now takes the server timestamp and
 * renders correct digits on the server, so there is nothing to defer.
 */

interface FloatingOffer {
  _id?: string;
  titleEn?: string;
  titleBn?: string;
  buttonTextEn?: string;
  buttonTextBn?: string;
  redirectLink?: string;
  badgeTextEn?: string;
  badgeTextBn?: string;
  endDate?: string | Date;
  expired?: boolean;
  stickyEnabled?: boolean;
  countdownEnabled?: boolean;
}

export interface FlashOfferFloatingProps {
  offers: FloatingOffer[];
  now?: number;
}

export default function FlashOfferFloating({
  offers,
  now,
}: FlashOfferFloatingProps) {
  const { t, lang } = useLanguage();
  const [dismissed, setDismissed] = useState<Set<string>>(() => new Set());

  const live = (offers ?? []).filter((o) => {
    if (!o?.stickyEnabled || o.expired) return false;
    if (dismissed.has(String(o._id))) return false;
    if (o.endDate && now) {
      const end = new Date(o.endDate).getTime();
      if (Number.isFinite(end) && end <= now) return false;
    }
    return Boolean(t(o.titleEn, o.titleBn));
  });

  if (live.length === 0) return null;

  // Only ever show one; stacking sticky bars buries the page.
  const offer = live[0];
  const id = String(offer._id);
  const cta = t(offer.buttonTextEn, offer.buttonTextBn);

  return (
    <div
      lang={lang}
      className="pointer-events-none fixed inset-x-0 bottom-[calc(64px+env(safe-area-inset-bottom))] z-130 lg:bottom-4"
    >
      <div className="shell">
        <aside
          aria-label={
            t(offer.badgeTextEn, offer.badgeTextBn) ||
            t("Limited time offer", "সীমিত সময়ের অফার")
          }
          className="surface-overlay pointer-events-auto mx-auto flex max-w-3xl items-center gap-3 border-accent/25 bg-ink-800/95 px-3 py-2.5 backdrop-blur-md sm:gap-4 sm:px-4"
        >
          <p className="min-w-0 flex-1 truncate text-sm font-semibold text-ink-50">
            {t(offer.titleEn, offer.titleBn)}
          </p>

          {offer.countdownEnabled && offer.endDate ? (
            <div className="hidden sm:block">
              <CountdownTimer
                endDate={offer.endDate}
                now={now}
                compact
                size="sm"
                labels={{
                  days: t("Days", "দিন"),
                  hours: t("Hrs", "ঘণ্টা"),
                  minutes: t("Min", "মিনিট"),
                  seconds: t("Sec", "সেকেন্ড"),
                }}
                expiredLabel={t("Ended", "শেষ")}
              />
            </div>
          ) : null}

          {offer.redirectLink && cta ? (
            <a
              href={offer.redirectLink}
              className="tap inline-flex shrink-0 items-center gap-1.5 rounded-md bg-accent px-4 py-2.5 text-xs font-semibold text-ink-950 transition-colors hover:bg-accent-hover"
            >
              <span className="hidden sm:inline">{cta}</span>
              <ArrowRight aria-hidden="true" className="size-3.5" />
            </a>
          ) : null}

          <button
            type="button"
            onClick={() => setDismissed((prev) => new Set(prev).add(id))}
            aria-label={t("Dismiss offer", "অফার বন্ধ করুন")}
            className="tap grid shrink-0 place-items-center rounded-md text-ink-400 transition-colors hover:text-ink-50"
          >
            <X aria-hidden="true" className="size-4" />
          </button>
        </aside>
      </div>
    </div>
  );
}
