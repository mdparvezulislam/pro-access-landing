"use client";

import { ArrowRight, MessageCircle } from "lucide-react";
import Link from "next/link";
import React from "react";

import { Reveal } from "@/components/ui/Reveal";
import { useLanguage } from "@/hooks/useLanguage";

/**
 * Final CTA — replaces TelegramCTA.
 *
 * Two things changed beyond styling. The old section hardcoded two Telegram
 * URLs directly in the component, bypassing the CMS `site.telegramLink` the
 * admin dashboard writes; those now come from settings and the link is omitted
 * if unset rather than pointing at a stale handle. And it restates the refund
 * policy and support route at the point of decision, instead of leaving both
 * buried in the footer.
 */
export const FinalCTA = ({
  telegramLink,
  telegramHandle,
}: {
  telegramLink?: string;
  telegramHandle?: string;
}) => {
  const { t, lang } = useLanguage();

  return (
    <section
      aria-labelledby="final-cta-title"
      lang={lang}
      className="py-(--section-y)"
    >
      <div className="shell">
        <Reveal className="surface relative overflow-hidden px-6 py-12 sm:px-10 sm:py-16">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-[radial-gradient(70%_100%_at_50%_0%,color-mix(in_srgb,var(--color-accent)_13%,transparent),transparent)]"
          />

          <div className="relative mx-auto flex max-w-[52ch] flex-col items-center text-center">
            <h2
              id="final-cta-title"
              className="text-2xl font-bold tracking-tight text-balance text-ink-50"
            >
              {t(
                "Ready to get access?",
                "অ্যাক্সেস নিতে প্রস্তুত?",
              )}
            </h2>

            <p className="mt-4 text-base text-ink-200">
              {t(
                "Pay with bKash, Nagad or Binance, submit your transaction ID, and an admin verifies it before your access is activated.",
                "বিকাশ, নগদ বা বাইন্যান্সে পেমেন্ট করুন, ট্রানজেকশন আইডি জমা দিন — অ্যাডমিন যাচাই করার পর আপনার অ্যাক্সেস চালু হবে।",
              )}
            </p>

            <div className="mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
              <a
                href="#vip"
                className="tap group inline-flex items-center justify-center gap-2 rounded-md bg-accent px-6 py-3.5 text-sm font-semibold text-ink-950 transition-colors duration-(--dur-base) hover:bg-accent-hover active:bg-accent-press"
              >
                {t("See VIP access", "ভিআইপি অ্যাক্সেস দেখুন")}
                <ArrowRight
                  aria-hidden="true"
                  className="size-4 transition-transform duration-(--dur-base) group-hover:translate-x-0.5"
                />
              </a>

              {telegramLink ? (
                <a
                  href={telegramLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="tap inline-flex items-center justify-center gap-2 rounded-md border border-(--hairline-strong) px-6 py-3.5 text-sm font-semibold text-ink-50 transition-colors hover:border-accent/40 hover:text-accent"
                >
                  <MessageCircle aria-hidden="true" className="size-4" />
                  {telegramHandle
                    ? t(`Message ${telegramHandle}`, `${telegramHandle}-এ মেসেজ করুন`)
                    : t("Message us first", "আগে মেসেজ করুন")}
                </a>
              ) : null}
            </div>

            <p className="mt-6 text-xs text-ink-400">
              {t("Changed your mind? Read the", "মত পরিবর্তন হয়েছে? পড়ুন আমাদের")}{" "}
              <Link
                href="/refund"
                className="font-semibold text-ink-200 underline underline-offset-4 hover:text-accent"
              >
                {t("refund policy", "রিফান্ড নীতি")}
              </Link>
              {t(" before you pay.", " — পেমেন্টের আগেই।")}
            </p>
          </div>
        </Reveal>
      </div>
    </section>
  );
};

export default FinalCTA;
