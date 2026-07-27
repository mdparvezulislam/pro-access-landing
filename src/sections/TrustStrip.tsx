"use client";

import { MessageCircle, RotateCcw, Users } from "lucide-react";
import Link from "next/link";
import React from "react";

import { CmsIcon } from "@/components/ui/CmsIcon";
import { Reveal } from "@/components/ui/Reveal";
import { useLanguage } from "@/hooks/useLanguage";

/**
 * Trust strip — sits directly under the hero, because this product takes money
 * by manual bKash/Nagad/Binance transfer with no escrow. The things a stranger
 * needs before they will send money to a phone number belong here, not in the
 * footer: who you can pay, how many people already did, how to get a refund,
 * and how to reach a human.
 *
 * Everything here is sourced or omitted. Specifically NOT rendered:
 *  - a response-time claim — no CMS field exists, and inventing "replies in 2h"
 *    is the kind of unverifiable promise that reads as fake;
 *  - a refund window in days — likewise no field; we link the actual policy;
 *  - the previous hardcoded "Verified System" caption stamped under every badge.
 */

interface TrustBadgeItem {
  id?: string;
  visible?: boolean;
  order?: number;
  icon?: string;
  textEn?: string;
  textBn?: string;
}

interface PaymentMethod {
  id?: string;
  name?: string;
  color?: string;
  enabled?: boolean;
  order?: number;
}

export interface TrustStripProps {
  badges?: TrustBadgeItem[] | Record<string, unknown>[];
  paymentMethods?: PaymentMethod[] | Record<string, unknown>[];
  stats?: { activeMembers: number; totalPayments: number } | null;
  telegramLink?: string;
}

export const TrustStrip = ({
  badges = [],
  paymentMethods = [],
  stats,
  telegramLink,
}: TrustStripProps) => {
  const { t, lang } = useLanguage();

  const visibleBadges = (badges as TrustBadgeItem[])
    .filter((b) => b?.visible !== false && (b?.textEn || b?.textBn))
    .sort((a, b) => (a?.order ?? 0) - (b?.order ?? 0));

  const methods = (paymentMethods as PaymentMethod[])
    .filter((m) => m?.enabled !== false && m?.name)
    .sort((a, b) => (a?.order ?? 0) - (b?.order ?? 0));

  const hasMembers = (stats?.activeMembers ?? 0) > 0;

  // If the CMS is empty and there are no real numbers, render nothing rather
  // than an empty bordered band.
  if (!visibleBadges.length && !methods.length && !hasMembers && !telegramLink) {
    return null;
  }

  return (
    <section
      aria-labelledby="trust-title"
      lang={lang}
      className="border-y border-(--hairline) bg-ink-900/60 py-10 sm:py-12"
    >
      <div className="shell">
        <h2 id="trust-title" className="sr-only">
          {t("Payment, refunds and support", "পেমেন্ট, রিফান্ড ও সাপোর্ট")}
        </h2>

        <Reveal className="flex flex-col gap-8">
          {/* Row 1 — the concrete facts */}
          <ul className="grid grid-cols-1 gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-4">
            {methods.length > 0 ? (
              <li className="flex flex-col gap-2">
                <span className="text-2xs font-semibold tracking-[0.14em] text-ink-400 uppercase">
                  {t("Pay with", "পেমেন্ট মাধ্যম")}
                </span>
                <span className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                  {methods.map((m) => (
                    <span
                      key={m.id ?? m.name}
                      className="text-sm font-semibold text-ink-50"
                      style={m.color ? { color: m.color } : undefined}
                    >
                      {m.name}
                    </span>
                  ))}
                </span>
              </li>
            ) : null}

            {hasMembers ? (
              <li className="flex flex-col gap-2">
                <span className="text-2xs font-semibold tracking-[0.14em] text-ink-400 uppercase">
                  {t("Active members", "সক্রিয় মেম্বার")}
                </span>
                <span className="flex items-center gap-2 text-sm font-semibold text-ink-50">
                  <Users aria-hidden="true" className="size-4 text-accent" />
                  <span className="tnum">
                    {stats!.activeMembers.toLocaleString(
                      lang === "bn" ? "bn-BD" : "en-US",
                    )}
                  </span>
                </span>
              </li>
            ) : null}

            <li className="flex flex-col gap-2">
              <span className="text-2xs font-semibold tracking-[0.14em] text-ink-400 uppercase">
                {t("Refunds", "রিফান্ড")}
              </span>
              <Link
                href="/refund"
                className="tap inline-flex items-center gap-2 text-sm font-semibold text-ink-50 underline decoration-(--hairline-strong) underline-offset-4 transition-colors hover:text-accent hover:decoration-accent"
              >
                <RotateCcw aria-hidden="true" className="size-4 text-accent" />
                {t("Read the refund policy", "রিফান্ড নীতি পড়ুন")}
              </Link>
            </li>

            {telegramLink ? (
              <li className="flex flex-col gap-2">
                <span className="text-2xs font-semibold tracking-[0.14em] text-ink-400 uppercase">
                  {t("Support", "সাপোর্ট")}
                </span>
                <a
                  href={telegramLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="tap inline-flex items-center gap-2 text-sm font-semibold text-ink-50 underline decoration-(--hairline-strong) underline-offset-4 transition-colors hover:text-accent hover:decoration-accent"
                >
                  <MessageCircle aria-hidden="true" className="size-4 text-accent" />
                  {t("Message us on Telegram", "টেলিগ্রামে মেসেজ করুন")}
                </a>
              </li>
            ) : null}
          </ul>

          {/* Row 2 — CMS-authored badges, if any */}
          {visibleBadges.length > 0 ? (
            <ul className="flex flex-wrap gap-x-6 gap-y-3 border-t border-(--hairline) pt-6">
              {visibleBadges.map((badge, i) => (
                <li
                  key={badge.id ?? i}
                  className="flex items-center gap-2 text-sm text-ink-200"
                >
                  <CmsIcon
                    name={badge.icon}
                    className="size-4 shrink-0 text-accent"
                  />
                  {t(badge.textEn, badge.textBn)}
                </li>
              ))}
            </ul>
          ) : null}
        </Reveal>
      </div>
    </section>
  );
};

export default TrustStrip;
