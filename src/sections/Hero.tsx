"use client";

import { ArrowRight } from "lucide-react";
import Image from "next/image";
import React from "react";

import { Reveal } from "@/components/ui/Reveal";
import { useLanguage } from "@/hooks/useLanguage";

interface HeroStat {
  valueEn?: string;
  valueBn?: string;
  labelEn?: string;
  labelBn?: string;
}

interface HeroData {
  badgeEn?: string;
  badgeBn?: string;
  titleEn?: string;
  titleBn?: string;
  titleAccentEn?: string;
  titleAccentBn?: string;
  descriptionEn?: string;
  descriptionBn?: string;
  cta1En?: string;
  cta1Bn?: string;
  cta2En?: string;
  cta2Bn?: string;
  stats?: HeroStat[];
}

export interface HeroProps {
  data?: HeroData | Record<string, unknown>;
  image?: string | null;
  imageAlt?: string;
}

/**
 * What came out of this section, deliberately:
 *
 *  - A floating "12K+ MEMBERS / 40+ COUNTRIES" card. Those numbers were
 *    hardcoded in the component — not from the CMS, not from anywhere. Same for
 *    a "2026 EDITION" badge and a "Verified / Secure Network" chip. Unsourced
 *    numbers are exactly what costs trust when there is no escrow.
 *  - Two animated blur orbs and a shimmering skeleton card standing in for a
 *    product. Replaced with the actual product image.
 *
 * Stats now render only from `hero.stats[]`, and only entries that actually
 * carry a value. Zero usable stats means the strip is omitted entirely.
 */
export const Hero = ({ data, image, imageAlt }: HeroProps) => {
  const { t, lang } = useLanguage();
  const hero = (data ?? {}) as HeroData;

  const title = t(hero.titleEn, hero.titleBn);
  const titleAccent = t(hero.titleAccentEn, hero.titleAccentBn);
  const description = t(hero.descriptionEn, hero.descriptionBn);
  const badge = t(hero.badgeEn, hero.badgeBn);
  const cta1 = t(hero.cta1En, hero.cta1Bn);
  const cta2 = t(hero.cta2En, hero.cta2Bn);

  const stats = (hero.stats ?? []).filter((s) => {
    const value = t(s.valueEn, s.valueBn);
    const label = t(s.labelEn, s.labelBn);
    return value.trim().length > 0 && label.trim().length > 0;
  });

  return (
    <section
      aria-labelledby="hero-title"
      lang={lang}
      className="relative overflow-hidden pt-24 pb-(--section-y) sm:pt-28"
    >
      {/* Single, static wash. Not animated, not a stack of blur orbs. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-[radial-gradient(60%_100%_at_50%_0%,color-mix(in_srgb,var(--color-accent)_11%,transparent),transparent_70%)]"
      />

      <div className="shell relative">
        <div className="grid items-center gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.85fr)] lg:gap-16">
          <div className="flex flex-col items-start">
            {badge ? (
              <Reveal className="mb-6">
                <span className="inline-flex items-center gap-2 rounded-full border border-accent/25 bg-accent/10 px-3 py-1.5 text-2xs font-semibold tracking-[0.14em] text-accent uppercase">
                  <span
                    aria-hidden="true"
                    className="size-1.5 rounded-full bg-accent"
                  />
                  {badge}
                </span>
              </Reveal>
            ) : null}

            <Reveal delay={60}>
              <h1
                id="hero-title"
                className="text-4xl font-bold tracking-tight text-balance text-ink-50"
              >
                {title}
                {titleAccent ? (
                  <>
                    {" "}
                    <span className="text-accent">{titleAccent}</span>
                  </>
                ) : null}
              </h1>
            </Reveal>

            {description ? (
              <Reveal delay={120}>
                <p className="mt-5 max-w-[52ch] text-base text-ink-200 sm:text-lg">
                  {description}
                </p>
              </Reveal>
            ) : null}

            <Reveal
              delay={180}
              className="mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center"
            >
              <a
                href="#vip"
                className="tap group inline-flex items-center justify-center gap-2 rounded-md bg-accent px-6 py-3.5 text-sm font-semibold text-ink-950 transition-colors duration-(--dur-base) hover:bg-accent-hover active:bg-accent-press"
              >
                {cta1 || t("See VIP access", "ভিআইপি অ্যাক্সেস দেখুন")}
                <ArrowRight
                  aria-hidden="true"
                  className="size-4 transition-transform duration-(--dur-base) group-hover:translate-x-0.5"
                />
              </a>
              <a
                href="#products"
                className="tap inline-flex items-center justify-center gap-2 rounded-md border border-(--hairline-strong) px-6 py-3.5 text-sm font-semibold text-ink-50 transition-colors duration-(--dur-base) hover:border-accent/40 hover:text-accent"
              >
                {cta2 || t("Browse products", "প্রোডাক্ট দেখুন")}
              </a>
            </Reveal>

            {stats.length > 0 ? (
              <Reveal
                delay={240}
                className="mt-10 grid w-full grid-cols-2 gap-x-6 gap-y-6 border-t border-(--hairline) pt-8 sm:grid-cols-4"
              >
                {stats.map((stat, i) => (
                  <div key={i} className="flex flex-col gap-1">
                    <span className="text-xl font-bold tracking-tight text-ink-50 tnum">
                      {t(stat.valueEn, stat.valueBn)}
                    </span>
                    <span className="text-2xs font-medium tracking-wide text-ink-400 uppercase">
                      {t(stat.labelEn, stat.labelBn)}
                    </span>
                  </div>
                ))}
              </Reveal>
            ) : null}
          </div>

          {/* Real product visual. Only the hero image gets priority. */}
          {image ? (
            <Reveal delay={120} className="relative hidden lg:block">
              <div className="surface relative overflow-hidden p-2">
                <div className="relative aspect-4/3 w-full overflow-hidden rounded-[calc(var(--radius-lg)-4px)]">
                  <Image
                    src={image}
                    alt={imageAlt || ""}
                    fill
                    priority
                    sizes="(min-width: 1024px) 46vw, 0px"
                    className="object-cover"
                  />
                </div>
              </div>
            </Reveal>
          ) : null}
        </div>
      </div>
    </section>
  );
};

export default Hero;
