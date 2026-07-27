"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */

import { ArrowRight, Check, Crown, Info, Rocket, Send, Sparkles } from "lucide-react";
import dynamic from "next/dynamic";
import React, { useMemo, useState } from "react";

import { Accordion } from "@/components/ui/Accordion";
import { Reveal } from "@/components/ui/Reveal";
import { useLanguage } from "@/hooks/useLanguage";
import { useCurrencyStore } from "@/store/useCurrencyStore";

/**
 * VIP marketing + pricing.
 *
 * Was 1,051 lines. The multi-step checkout modal (coupon validation, payment
 * selection, session write, redirect countdown) now lives in
 * ./vip/VIPCheckoutModal and is code-split — a visitor who never opens checkout
 * never downloads it.
 *
 * Data now arrives as props from the server. It used to be fetched client-side
 * via useVIPPlans()/useVIPStats() and `return null` until both landed, which
 * meant the highest-value block on the page was invisible to crawlers and
 * guaranteed a layout shift on every visit.
 */

const VIPCheckoutModal = dynamic(() => import("./vip/VIPCheckoutModal"), {
  ssr: false,
});

/** Show this many benefits, then let the reader ask for the rest. */
const BULLETS_BEFORE_FOLD = 6;

export interface VIPSectionProps {
  plan: Record<string, any> | null;
  stats?: { activeMembers: number; totalPayments: number } | null;
}

export default function VIPSection({ plan, stats }: VIPSectionProps) {
  const { t, lang } = useLanguage();
  const { currentCurrency } = useCurrencyStore();
  const [showCheckout, setShowCheckout] = useState(false);
  const [track, setTrack] = useState<"official" | "starter">("official");
  const [bulletsExpanded, setBulletsExpanded] = useState(false);

  const isBDT = currentCurrency === "BDT";
  const symbol = isBDT ? "BDT" : "USDT";
  const isOfficial = track === "official";

  const lists = useMemo(() => {
    const sortVisible = (arr: any) =>
      ((arr ?? []) as any[])
        .filter((x) => x?.visible !== false)
        .sort((a, b) => (a?.order ?? 0) - (b?.order ?? 0));
    return {
      bullets: sortVisible(plan?.bulletPoints),
      highlights: sortVisible(plan?.keyHighlights),
      notices: ((plan?.notices ?? []) as any[]).filter((n) => n?.visible !== false),
      faqs: sortVisible(plan?.faqs),
    };
  }, [plan]);

  // Empty state: the CMS has no featured, visible VIP plan.
  if (!plan) {
    return (
      <section
        id="vip"
        aria-labelledby="vip-title"
        lang={lang}
        className="py-(--section-y)"
      >
        <div className="shell">
          <div className="surface mx-auto max-w-[52ch] px-6 py-12 text-center">
            <Crown aria-hidden="true" className="mx-auto mb-4 size-6 text-accent" />
            <h2 id="vip-title" className="text-xl font-bold text-ink-50">
              {t("VIP membership opens soon", "ভিআইপি মেম্বারশিপ শীঘ্রই আসছে")}
            </h2>
            <p className="mt-3 text-sm text-ink-200">
              {t(
                "No membership plan is published right now. Check the products below, or message us on Telegram to be told when it opens.",
                "এই মুহূর্তে কোনো মেম্বারশিপ প্ল্যান প্রকাশিত নেই। নিচের প্রোডাক্টগুলো দেখুন, অথবা কখন চালু হবে জানতে টেলিগ্রামে মেসেজ করুন।",
              )}
            </p>
          </div>
        </div>
      </section>
    );
  }

  const price = (bdt: unknown, usdt: unknown) => {
    const raw = Number(isBDT ? bdt : usdt);
    if (!Number.isFinite(raw)) return null;
    return raw.toLocaleString(lang === "bn" ? "bn-BD" : "en-US");
  };

  const hasDiscount = isOfficial
    ? Boolean(plan.enableDiscount && plan.discountPercent > 0)
    : Boolean(plan.starterEnableDiscount && (plan.starterDiscountPercent ?? 0) > 0);

  const discountPercent = isOfficial
    ? plan.discountPercent
    : plan.starterDiscountPercent;

  const rows = isOfficial
    ? [
        {
          key: "official",
          label: t("Full price", "সম্পূর্ণ মূল্য"),
          value: price(plan.officialPriceBDT, plan.officialPriceUSDT),
          strike: hasDiscount,
        },
        {
          key: "start",
          label: t("Start with", "শুরু করুন"),
          value: price(plan.officialStarterBDT, plan.officialStarterUSDT),
          emphasis: true,
        },
        ...(plan.enableInstallments
          ? [
              {
                key: "monthly",
                label: t("Then monthly", "এরপর মাসিক"),
                value: price(plan.officialMonthlyBDT, plan.officialMonthlyUSDT),
              },
            ]
          : []),
        ...(hasDiscount
          ? [
              {
                key: "now",
                label: t(`Now ${discountPercent}% off`, `এখন ${discountPercent}% ছাড়`),
                value: price(plan.discountPriceBDT, plan.discountPriceUSDT),
                accent: true,
              },
            ]
          : []),
      ]
    : [
        {
          key: "official",
          label: t("Full price", "সম্পূর্ণ মূল্য"),
          value: price(
            plan.starterOfficialBDT ?? plan.officialPriceBDT,
            plan.starterOfficialUSDT ?? plan.officialPriceUSDT,
          ),
          strike: true,
        },
        {
          key: "start",
          label: t("Starter price", "স্টার্টার মূল্য"),
          value: price(plan.starterPriceBDT, plan.starterPriceUSDT),
          emphasis: true,
        },
        ...(plan.enableInstallments
          ? [
              {
                key: "monthly",
                label: t("Then monthly", "এরপর মাসিক"),
                value: price(plan.starterMonthlyBDT, plan.starterMonthlyUSDT),
              },
            ]
          : []),
        ...(hasDiscount
          ? [
              {
                key: "now",
                label: t(`Now ${discountPercent}% off`, `এখন ${discountPercent}% ছাড়`),
                value: price(
                  plan.starterDiscountPriceBDT,
                  plan.starterDiscountPriceUSDT,
                ),
                accent: true,
              },
            ]
          : []),
      ].filter((r) => r.value !== null);

  const visibleBullets = bulletsExpanded
    ? lists.bullets
    : lists.bullets.slice(0, BULLETS_BEFORE_FOLD);
  const hiddenCount = Math.max(0, lists.bullets.length - BULLETS_BEFORE_FOLD);

  return (
    <>
      <section
        id="vip"
        aria-labelledby="vip-title"
        lang={lang}
        className="relative py-(--section-y)"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-(--hairline-strong) to-transparent"
        />

        <div className="shell">
          <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:gap-16">
            {/* ---------- Left: proposition ---------- */}
            <div>
              <Reveal className="flex flex-col gap-4">
                {t(plan.badgeEn, plan.badgeBn) ? (
                  <span className="inline-flex w-fit items-center gap-2 rounded-full border border-accent/25 bg-accent/10 px-3 py-1.5 text-2xs font-semibold tracking-[0.14em] text-accent uppercase">
                    <Crown aria-hidden="true" className="size-3.5" />
                    {t(plan.badgeEn, plan.badgeBn)}
                  </span>
                ) : null}

                <h2
                  id="vip-title"
                  className="text-3xl font-bold tracking-tight text-balance text-ink-50"
                >
                  {t(plan.titleEn, plan.titleBn)}
                </h2>

                {t(plan.subtitleEn, plan.subtitleBn) ? (
                  <p className="max-w-[54ch] text-base text-ink-200">
                    {t(plan.subtitleEn, plan.subtitleBn)}
                  </p>
                ) : null}
              </Reveal>

              {stats && stats.activeMembers > 0 ? (
                <Reveal
                  delay={80}
                  className="mt-6 flex flex-wrap gap-x-8 gap-y-3 text-sm text-ink-200"
                >
                  <span>
                    <strong className="font-semibold text-ink-50 tnum">
                      {stats.activeMembers.toLocaleString(
                        lang === "bn" ? "bn-BD" : "en-US",
                      )}
                    </strong>{" "}
                    {t("active members", "সক্রিয় মেম্বার")}
                  </span>
                  {stats.totalPayments > 0 ? (
                    <span>
                      <strong className="font-semibold text-ink-50 tnum">
                        {stats.totalPayments.toLocaleString(
                          lang === "bn" ? "bn-BD" : "en-US",
                        )}
                      </strong>{" "}
                      {t("verified payments", "যাচাইকৃত পেমেন্ট")}
                    </span>
                  ) : null}
                </Reveal>
              ) : null}

              {lists.highlights.length > 0 ? (
                <Reveal delay={120} className="mt-8">
                  <ul className="flex flex-wrap gap-2">
                    {lists.highlights.map((h: any) => (
                      <li
                        key={h.id}
                        className="rounded-full border border-(--hairline) px-3 py-1.5 text-xs text-ink-200"
                      >
                        {t(h.textEn, h.textBn)}
                      </li>
                    ))}
                  </ul>
                </Reveal>
              ) : null}

              {/* Benefits — progressive disclosure instead of a 620px scroll box */}
              {lists.bullets.length > 0 ? (
                <Reveal delay={160} className="mt-10">
                  <h3 className="mb-4 text-2xs font-semibold tracking-[0.14em] text-ink-400 uppercase">
                    {t("What you get", "আপনি যা পাচ্ছেন")}
                  </h3>
                  <ul className="flex flex-col gap-3">
                    {visibleBullets.map((b: any) => (
                      <li key={b.id} className="flex items-start gap-3">
                        <span
                          aria-hidden="true"
                          className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-full ${
                            b.highlighted
                              ? "bg-accent text-ink-950"
                              : "bg-ink-700 text-accent"
                          }`}
                        >
                          <Check className="size-3" strokeWidth={3} />
                        </span>
                        <span
                          className={`text-sm sm:text-base ${
                            b.highlighted
                              ? "font-semibold text-ink-50"
                              : "text-ink-200"
                          }`}
                        >
                          {t(b.textEn, b.textBn)}
                        </span>
                      </li>
                    ))}
                  </ul>

                  {hiddenCount > 0 ? (
                    <button
                      type="button"
                      onClick={() => setBulletsExpanded((v) => !v)}
                      aria-expanded={bulletsExpanded}
                      className="tap mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-accent underline underline-offset-4 transition-colors hover:text-accent-hover"
                    >
                      {bulletsExpanded
                        ? t("Show less", "কম দেখুন")
                        : t(`Show ${hiddenCount} more`, `আরও ${hiddenCount}টি দেখুন`)}
                    </button>
                  ) : null}
                </Reveal>
              ) : null}
            </div>

            {/* ---------- Right: pricing ---------- */}
            <Reveal delay={80} className="lg:sticky lg:top-24 lg:self-start">
              <div className="surface overflow-hidden">
                {/* Track switch — real tabs, keyboard operable */}
                <div
                  role="tablist"
                  aria-label={t("Pricing track", "প্রাইসিং ট্র্যাক")}
                  className="grid grid-cols-2 border-b border-(--hairline)"
                >
                  {(
                    [
                      { id: "official", label: t("Official", "অফিসিয়াল"), Icon: Crown },
                      { id: "starter", label: t("Starter", "স্টার্টার"), Icon: Rocket },
                    ] as const
                  ).map(({ id, label, Icon }) => (
                    <button
                      key={id}
                      role="tab"
                      type="button"
                      id={`vip-tab-${id}`}
                      aria-selected={track === id}
                      aria-controls="vip-price-panel"
                      onClick={() => setTrack(id)}
                      className={`tap flex items-center justify-center gap-2 px-4 py-3.5 text-sm font-semibold transition-colors duration-(--dur-base) ${
                        track === id
                          ? "bg-accent/10 text-accent"
                          : "text-ink-400 hover:text-ink-50"
                      }`}
                    >
                      <Icon aria-hidden="true" className="size-4" />
                      {label}
                    </button>
                  ))}
                </div>

                <div
                  id="vip-price-panel"
                  role="tabpanel"
                  aria-labelledby={`vip-tab-${track}`}
                  className="p-5 sm:p-6"
                >
                  <dl className="flex flex-col gap-px overflow-hidden rounded-md">
                    {rows.map((row: any) => (
                      <div
                        key={row.key}
                        className={`flex items-baseline justify-between gap-4 px-4 py-3.5 ${
                          row.accent
                            ? "bg-accent/10"
                            : row.emphasis
                              ? "bg-ink-700/60"
                              : "bg-ink-700/25"
                        }`}
                      >
                        <dt
                          className={`text-sm ${
                            row.accent ? "font-semibold text-accent" : "text-ink-200"
                          }`}
                        >
                          {row.label}
                        </dt>
                        <dd
                          className={`text-right tnum ${
                            row.strike
                              ? "text-sm text-ink-400 line-through"
                              : row.accent
                                ? "text-xl font-bold text-accent"
                                : row.emphasis
                                  ? "text-xl font-bold text-ink-50"
                                  : "text-base font-semibold text-ink-50"
                          }`}
                        >
                          {row.value}
                          <span className="ml-1 text-2xs font-medium text-ink-400">
                            {symbol}
                          </span>
                        </dd>
                      </div>
                    ))}
                  </dl>

                  <button
                    type="button"
                    onClick={() => setShowCheckout(true)}
                    className="tap mt-5 flex w-full items-center justify-center gap-2 rounded-md bg-accent px-6 py-4 text-sm font-semibold text-ink-950 transition-colors duration-(--dur-base) hover:bg-accent-hover active:bg-accent-press"
                  >
                    {t(plan.buttonTextEn, plan.buttonTextBn) ||
                      t("Get VIP access", "ভিআইপি অ্যাক্সেস নিন")}
                    <ArrowRight aria-hidden="true" className="size-4" />
                  </button>

                  <p className="mt-3 text-center text-xs text-ink-400">
                    {t(
                      "You pay by bKash, Nagad or Binance, then submit your transaction ID.",
                      "বিকাশ, নগদ বা বাইন্যান্সে পেমেন্ট করে ট্রানজেকশন আইডি জমা দিন।",
                    )}
                  </p>

                  {lists.notices.length > 0 ? (
                    <ul className="mt-5 flex flex-col gap-2 border-t border-(--hairline) pt-5">
                      {lists.notices.map((n: any) => (
                        <li
                          key={n.id}
                          className={`flex items-start gap-2 text-xs ${
                            n.type === "warning" ? "text-critical" : "text-ink-200"
                          }`}
                        >
                          {n.type === "offer" ? (
                            <Sparkles aria-hidden="true" className="mt-0.5 size-3.5 shrink-0 text-accent" />
                          ) : (
                            <Info aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
                          )}
                          {t(n.textEn, n.textBn)}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              </div>

              {plan.telegramLink ? (
                <a
                  href={plan.telegramLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="tap mt-4 flex items-center justify-center gap-2 rounded-md border border-(--hairline-strong) px-4 py-3 text-sm font-semibold text-ink-200 transition-colors hover:border-accent/40 hover:text-accent"
                >
                  <Send aria-hidden="true" className="size-4" />
                  {t("Ask a question first", "আগে প্রশ্ন করুন")}
                </a>
              ) : null}
            </Reveal>
          </div>

          {/* ---------- Plan FAQs ---------- */}
          {lists.faqs.length > 0 ? (
            <Reveal className="mt-16 max-w-[68ch]">
              <h3 className="mb-2 text-xl font-bold tracking-tight text-ink-50">
                {t("Questions about VIP", "ভিআইপি সম্পর্কে প্রশ্ন")}
              </h3>
              <Accordion
                headingLevel={4}
                items={lists.faqs.map((f: any) => ({
                  id: String(f.id),
                  question: t(f.qEn, f.qBn),
                  answer: t(f.aEn, f.aBn),
                  lang,
                }))}
              />
            </Reveal>
          ) : null}
        </div>
      </section>

      {showCheckout ? (
        <VIPCheckoutModal
          plan={plan}
          pricingTrack={track}
          onClose={() => setShowCheckout(false)}
        />
      ) : null}
    </>
  );
}
