"use client";

import { Zap } from "lucide-react";
import React from "react";

import { CmsIcon } from "@/components/ui/CmsIcon";
import { Reveal } from "@/components/ui/Reveal";
import { Section, SectionHeader } from "@/components/ui/Section";
import { useLanguage } from "@/hooks/useLanguage";

interface FeatureItem {
  id?: string;
  visible?: boolean;
  order?: number;
  icon?: string;
  titleEn?: string;
  titleBn?: string;
  descriptionEn?: string;
  descriptionBn?: string;
}

interface FeaturesSectionCopy {
  titleEn?: string;
  titleBn?: string;
  descriptionEn?: string;
  descriptionBn?: string;
}

/**
 * Note: `page.tsx` passes `settings.featuresSection`, but `SettingsSchema` has
 * no such field — it has always resolved to undefined. Rather than add a field
 * to a model this task must not touch, the section falls back to its own copy
 * and picks up CMS text automatically if that field is ever added.
 */
export const Features = ({
  data,
  section,
}: {
  data?: unknown[];
  section?: FeaturesSectionCopy | Record<string, unknown>;
}) => {
  const { t, lang } = useLanguage();
  const copy = (section ?? {}) as FeaturesSectionCopy;

  const features = ((data ?? []) as FeatureItem[])
    .filter((f) => f?.visible !== false && (f?.titleEn || f?.titleBn))
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  if (features.length === 0) return null;

  return (
    <Section id="features" titleId="features-title" lang={lang}>
      <SectionHeader
        titleId="features-title"
        lang={lang}
        eyebrow={t("How it works", "কীভাবে কাজ করে")}
        title={
          t(copy.titleEn, copy.titleBn) ||
          t("Built for people who actually use it", "যারা সত্যিই ব্যবহার করেন তাদের জন্য")
        }
        description={t(copy.descriptionEn, copy.descriptionBn) || undefined}
      />

      <ul className="grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
        {features.map((feature, i) => (
          <Reveal as="li" key={feature.id ?? i} delay={Math.min(i, 3) * 60}>
            <CmsIcon
              name={feature.icon}
              fallback={Zap}
              className="mb-4 size-5 text-accent"
            />
            <h3 className="mb-2 text-base font-semibold text-ink-50">
              {t(feature.titleEn, feature.titleBn)}
            </h3>
            <p className="max-w-[42ch] text-sm text-ink-200">
              {t(feature.descriptionEn, feature.descriptionBn)}
            </p>
          </Reveal>
        ))}
      </ul>
    </Section>
  );
};

export default Features;
