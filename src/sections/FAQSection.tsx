"use client";

import React from "react";

import { Accordion } from "@/components/ui/Accordion";
import { Reveal } from "@/components/ui/Reveal";
import { Section, SectionHeader } from "@/components/ui/Section";
import { useLanguage } from "@/hooks/useLanguage";

interface FAQItem {
  _id?: string;
  id?: string;
  visible?: boolean;
  order?: number;
  qEn?: string;
  qBn?: string;
  aEn?: string;
  aBn?: string;
}

/**
 * The previous accordion was a styled <button> with no `aria-expanded`, no
 * `aria-controls`, no heading wrapper and no region role — invisible as a
 * disclosure to assistive tech. It now uses the shared Accordion primitive,
 * which implements the WAI-ARIA disclosure pattern (multiple panels open).
 */
export const FAQSection = ({
  data,
  telegramLink,
}: {
  data?: unknown[];
  telegramLink?: string;
}) => {
  const { t, lang } = useLanguage();

  const faqs = ((data ?? []) as FAQItem[])
    .filter((f) => f?.visible !== false && (f?.qEn || f?.qBn))
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  if (faqs.length === 0) return null;

  return (
    <Section id="faq" titleId="faq-title" lang={lang}>
      <div className="grid gap-10 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:gap-16">
        <div>
          <SectionHeader
            titleId="faq-title"
            lang={lang}
            eyebrow={t("FAQ", "সাধারণ প্রশ্ন")}
            title={t("Before you pay", "পেমেন্টের আগে")}
            description={t(
              "Payment is manual, so it is worth reading these first.",
              "পেমেন্ট ম্যানুয়াল, তাই আগে এগুলো পড়ে নেওয়া ভালো।",
            )}
          />

          {telegramLink ? (
            <Reveal>
              <a
                href={telegramLink}
                target="_blank"
                rel="noopener noreferrer"
                className="tap inline-flex items-center gap-2 text-sm font-semibold text-accent underline underline-offset-4 hover:text-accent-hover"
              >
                {t("Still unsure? Ask on Telegram", "এখনও প্রশ্ন আছে? টেলিগ্রামে জিজ্ঞাসা করুন")}
              </a>
            </Reveal>
          ) : null}
        </div>

        <Reveal>
          <Accordion
            headingLevel={3}
            items={faqs.map((faq, i) => ({
              id: String(faq._id ?? faq.id ?? i),
              question: t(faq.qEn, faq.qBn),
              answer: t(faq.aEn, faq.aBn),
              lang,
            }))}
          />
        </Reveal>
      </div>
    </Section>
  );
};

export default FAQSection;
