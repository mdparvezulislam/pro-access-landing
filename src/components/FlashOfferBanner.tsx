"use client";

import { ArrowRight } from "lucide-react";
import React from "react";

import CountdownTimer from "./CountdownTimer";
import { useLanguage } from "@/hooks/useLanguage";

/**
 * Flash offer banner.
 *
 * Handles all three states the CMS can produce: no offer (caller renders
 * nothing), an offer already flagged expired, and an offer whose end date has
 * passed since the page was cached. The countdown receives the server render
 * timestamp so it agrees across hydration and can never show negative time.
 *
 * Three near-identical 60-line variants collapsed into one layout with a
 * density switch — the previous `hero` / `default` / `compact` blocks differed
 * only in padding and icon choice.
 */

interface FlashOfferData {
  _id?: string;
  titleEn?: string;
  titleBn?: string;
  subtitleEn?: string;
  subtitleBn?: string;
  buttonTextEn?: string;
  buttonTextBn?: string;
  badgeTextEn?: string;
  badgeTextBn?: string;
  redirectLink?: string;
  endDate?: string | Date;
  expired?: boolean;
  slotSystemEnabled?: boolean;
  totalSlots?: number;
  remainingSlots?: number;
  countdownEnabled?: boolean;
}

export interface FlashOfferBannerProps {
  offer: FlashOfferData;
  now?: number;
  variant?: "default" | "compact" | "hero";
  className?: string;
}

export default function FlashOfferBanner({
  offer,
  now,
  variant = "default",
  className = "",
}: FlashOfferBannerProps) {
  const { t, lang } = useLanguage();

  if (!offer || offer.expired) return null;

  // Guard against a stale ISR page serving an offer that has since ended.
  if (offer.endDate && now) {
    const end = new Date(offer.endDate).getTime();
    if (Number.isFinite(end) && end <= now) return null;
  }

  const title = t(offer.titleEn, offer.titleBn);
  if (!title) return null;

  const subtitle = t(offer.subtitleEn, offer.subtitleBn);
  const badge = t(offer.badgeTextEn, offer.badgeTextBn);
  const cta = t(offer.buttonTextEn, offer.buttonTextBn);

  const slotsLeft = Math.max(0, offer.remainingSlots ?? 0);
  const showSlots = Boolean(offer.slotSystemEnabled && (offer.totalSlots ?? 0) > 0);
  const compact = variant === "compact";

  return (
    <aside
      lang={lang}
      aria-label={badge || t("Limited time offer", "সীমিত সময়ের অফার")}
      className={`rounded-lg border border-accent/25 bg-accent/[0.07] ${
        compact ? "p-4" : "p-5 sm:p-6"
      } ${className}`}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          {badge ? (
            <p className="mb-1.5 text-2xs font-semibold tracking-[0.14em] text-accent uppercase">
              {badge}
            </p>
          ) : null}

          <p
            className={`font-bold tracking-tight text-ink-50 ${
              variant === "hero" ? "text-xl sm:text-2xl" : "text-base sm:text-lg"
            }`}
          >
            {title}
          </p>

          {subtitle && !compact ? (
            <p className="mt-1 max-w-[52ch] text-sm text-ink-200">{subtitle}</p>
          ) : null}

          {showSlots ? (
            <p className="mt-2 text-xs font-semibold text-critical">
              {t(
                `Only ${slotsLeft} left`,
                `মাত্র ${slotsLeft}টি বাকি`,
              )}
            </p>
          ) : null}
        </div>

        <div className="flex shrink-0 flex-col items-start gap-3 sm:items-end">
          {offer.countdownEnabled && offer.endDate ? (
            <CountdownTimer
              endDate={offer.endDate}
              now={now}
              size={compact ? "sm" : "md"}
              labels={{
                days: t("Days", "দিন"),
                hours: t("Hrs", "ঘণ্টা"),
                minutes: t("Min", "মিনিট"),
                seconds: t("Sec", "সেকেন্ড"),
              }}
              expiredLabel={t("Offer ended", "অফার শেষ")}
            />
          ) : null}

          {offer.redirectLink && cta ? (
            <a
              href={offer.redirectLink}
              className="tap inline-flex items-center justify-center gap-2 rounded-md bg-accent px-5 py-3 text-sm font-semibold text-ink-950 transition-colors duration-(--dur-base) hover:bg-accent-hover active:bg-accent-press"
            >
              {cta}
              <ArrowRight aria-hidden="true" className="size-4" />
            </a>
          ) : null}
        </div>
      </div>
    </aside>
  );
}
