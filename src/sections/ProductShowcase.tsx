"use client";

import { Check, ExternalLink, Lock, Send } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import React, { useCallback, useEffect, useRef, useState } from "react";

import { Reveal } from "@/components/ui/Reveal";
import { Section, SectionHeader } from "@/components/ui/Section";
import { useLanguage } from "@/hooks/useLanguage";
import { useCurrencyStore } from "@/store/useCurrencyStore";
import { useStore } from "@/store/useStore";
import { trackAddToCart } from "@/utils/facebookPixel";

const EAGER_CARDS = 3;

interface ProductPlan {
  id: string;
  priceTk: number;
  originalPriceTk?: number;
  nameEn?: string;
  nameBn?: string;
  duration?: string;
  isPopular?: boolean;
  priceUsd?: number;
}

interface ProductBullet {
  id: string;
  visible?: boolean;
  order?: number;
  textEn?: string;
  textBn?: string;
  highlighted?: boolean;
}

interface ProductItem {
  _id?: string;
  id?: string;
  visible?: boolean;
  order?: number;
  image?: string;
  titleEn?: string;
  titleBn?: string;
  subtitleEn?: string;
  subtitleBn?: string;
  badgeEn?: string;
  badgeBn?: string;
  shortDescriptionEn?: string;
  shortDescriptionBn?: string;
  slug?: string;
  tgPostLink?: string;
  telegramLink?: string;
  plans?: ProductPlan[];
  bulletPoints?: ProductBullet[];
  buttonTextEn?: string;
  buttonTextBn?: string;
}

function Legend() {
  const { t } = useLanguage();
  return (
    <div
      aria-hidden="true"
      className="mb-4 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-ink-200"
    >
      <span className="inline-flex items-center gap-1.5">
        <Check strokeWidth={3} className="size-3.5 text-accent" />
        {t("Key highlight", "মূল বৈশিষ্ট্য")}
      </span>
      <span className="inline-flex items-center gap-1.5 text-ink-400">
        <Lock className="size-3.5" />
        {t("Additional detail", "অতিরিক্ত তথ্য")}
      </span>
    </div>
  );
}

function useIntersection(ref: React.RefObject<Element | null>, options?: IntersectionObserverInit) {
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          io.disconnect();
        }
      },
      { rootMargin: "200px", ...options },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref, options]);
  return inView;
}

function ProductCard({
  product,
  onSelect,
  index,
}: {
  product: ProductItem;
  onSelect: (p: ProductItem, plan: ProductPlan) => void;
  index: number;
}) {
  const { t, lang } = useLanguage();
  const { convertPrice, currentCurrency } = useCurrencyStore();

  const cardRef = useRef<HTMLDivElement>(null);
  const gridInView = useIntersection(cardRef);
  const mountGrid = index < EAGER_CARDS || gridInView;

  const gridId = `grid-${product._id ?? product.id ?? index}`;

  const plans = product.plans ?? [];
  const recommendedId = (() => {
    const flagged = plans.find((p: any) => p.isPopular);
    if (flagged) return flagged.id;
    const lifetime = plans.find(
      (p: any) =>
        p.duration === "Lifetime" || p.nameEn?.toLowerCase().includes("lifetime"),
    );
    if (lifetime) return lifetime.id;
    if (plans.length === 3) return plans[1]?.id;
    return plans[plans.length - 1]?.id;
  })();

  const [selectedId, setSelectedId] = useState(() => recommendedId ?? plans[0]?.id);
  const selected = plans.find((p: any) => p.id === selectedId) ?? plans[0];

  const bullets = (product.bulletPoints ?? [])
    .filter((b) => b?.visible !== false)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  const title = t(product.titleEn, product.titleBn);
  const subtitle = t(product.subtitleEn, product.subtitleBn);
  const badge = t(product.badgeEn, product.badgeBn);
  const valueStatement = subtitle || t(product.shortDescriptionEn, product.shortDescriptionBn);

  return (
    <Reveal as="article" delay={Math.min(index, 3) * 60} className="contents">
      <div ref={cardRef} className="surface overflow-hidden">
        <div className="flex flex-col gap-6 p-5 sm:p-7">
          {/* ---- Header row ---- */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
            {/* Thumbnail + title area */}
            <div className="flex items-start gap-4 sm:flex-1">
              {product.image ? (
                <div className="relative size-20 shrink-0 overflow-hidden rounded-md border border-(--hairline) sm:size-[90px]">
                  <Image
                    src={product.image}
                    alt=""
                    fill
                    sizes="90px"
                    priority={index === 0}
                    className="object-cover"
                  />
                </div>
              ) : (
                <div className="grid size-20 shrink-0 place-items-center rounded-md border border-(--hairline) bg-ink-800 sm:size-[90px]">
                  <span className="text-2xl font-bold text-ink-400">
                    {title.trim().charAt(0).toUpperCase() || "?"}
                  </span>
                </div>
              )}

              <div className="min-w-0 flex-1">
                {badge ? (
                  <span className="mb-1.5 inline-block rounded-full border border-accent/25 bg-accent/10 px-2.5 py-0.5 text-2xs font-semibold tracking-[0.14em] text-accent uppercase">
                    {badge}
                  </span>
                ) : null}
                <h2 className="text-xl font-bold tracking-tight text-ink-50 sm:text-2xl">
                  {title}
                </h2>
                {valueStatement ? (
                  <p className="mt-1 max-w-[50ch] text-sm text-ink-200">
                    {valueStatement}
                  </p>
                ) : null}
              </div>
            </div>

            {/* Proof pill (desktop: right side) */}
            <div className="flex flex-col items-start gap-3 sm:items-end sm:self-start sm:pt-1">
              {product.tgPostLink ? (
                <a
                  href={product.tgPostLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="tap inline-flex items-center gap-1.5 rounded-md border border-telegram/30 bg-telegram/5 px-3 py-1.5 text-2xs font-semibold text-telegram transition-colors hover:bg-telegram/10"
                >
                  <ExternalLink aria-hidden="true" className="size-3" />
                  {t("Verified Proof", "ভেরিফাইড প্রুফ")}
                </a>
              ) : null}
            </div>
          </div>

          {/* ---- Feature grid ---- */}
          {bullets.length > 0 && mountGrid ? (
            <div>
              <h3 className="mb-3 flex items-center gap-2 text-2xs font-semibold tracking-[0.14em] text-ink-400 uppercase">
                <Check strokeWidth={3} className="size-3.5 text-accent" aria-hidden="true" />
                {t("Product Highlights", "প্রোডাক্ট হাইলাইটস")}
              </h3>

              <Legend />

              <div
                id={gridId}
                role="region"
                aria-label={t("Feature list", "ফিচার তালিকা")}
                className="max-h-[400px] overflow-y-auto overscroll-contain"
                style={{ scrollbarWidth: "thin" }}
              >
                <ul className="grid gap-2 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
                  {bullets.map((b) => {
                    const isHighlighted = b.highlighted === true;
                    return (
                      <li
                        key={b.id}
                        className={`flex items-start gap-2.5 rounded-md border px-3 py-2.5 ${
                          isHighlighted
                            ? "border-accent/20 bg-accent/[0.04]"
                            : "border-(--hairline) bg-transparent"
                        }`}
                      >
                        {isHighlighted ? (
                          <>
                            <Check
                              strokeWidth={3}
                              aria-hidden="true"
                              className="mt-0.5 size-4 shrink-0 text-accent"
                            />
                            <span className="sr-only">
                              {t("Included: ", "অন্তর্ভুক্ত: ")}
                            </span>
                          </>
                        ) : (
                          <>
                            <Lock
                              aria-hidden="true"
                              className="mt-0.5 size-3.5 shrink-0 text-ink-400"
                            />
                            <span className="sr-only">
                              {t("Additional: ", "অতিরিক্ত: ")}
                            </span>
                          </>
                        )}
                        <span
                          className={`text-sm leading-snug ${
                            isHighlighted
                              ? "font-medium text-ink-50"
                              : "text-ink-400"
                          }`}
                        >
                          {t(b.textEn, b.textBn)}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          ) : null}
        </div>
      </div>

      {/* ---- Pricing + CTA ---- */}
      {selected ? (
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="surface flex flex-wrap items-baseline gap-x-4 gap-y-1 px-5 py-4 sm:flex-1 sm:px-6">
            {plans.length > 1 ? (
              <div className="flex w-full flex-wrap gap-2">
                {plans.map((plan: any) => {
                  const isSelected = plan.id === selectedId;
                  return (
                    <button
                      key={plan.id}
                      type="button"
                      onClick={() => setSelectedId(plan.id)}
                      className={`tap rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                        isSelected
                          ? "bg-accent text-ink-950"
                          : "border border-(--hairline-strong) text-ink-200 hover:border-accent/40"
                      }`}
                    >
                      {t(plan.nameEn, plan.nameBn)}
                    </button>
                  );
                })}
              </div>
            ) : null}

            <div className="flex flex-wrap items-baseline gap-3">
              {selected.originalPriceTk && selected.originalPriceTk > selected.priceTk ? (
                <>
                  <span className="tnum text-lg text-ink-400 line-through">
                    {convertPrice(selected.originalPriceTk).amount}
                  </span>
                  <span className="rounded-full bg-accent/15 px-2 py-0.5 text-xs font-bold text-accent">
                    &minus;
                    {Math.round(
                      ((selected.originalPriceTk - selected.priceTk) /
                        selected.originalPriceTk) *
                        100,
                    )}
                    %
                  </span>
                </>
              ) : null}

              <span className="tnum flex items-baseline gap-1 text-2xl font-bold text-ink-50">
                {convertPrice(selected.priceTk).amount}
                <span className="text-xs font-medium text-ink-400">
                  {convertPrice(selected.priceTk).currency}
                </span>
              </span>

              {currentCurrency === "USDT" && selected.priceTk ? (
                <span className="tnum text-xs text-ink-400">
                  ≈ {selected.priceTk.toLocaleString()} BDT
                </span>
              ) : null}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onSelect(product, selected)}
            className="tap inline-flex shrink-0 items-center justify-center gap-2 rounded-md bg-accent px-8 py-4 text-sm font-semibold text-ink-950 transition-colors duration-(--dur-base) hover:bg-accent-hover active:bg-accent-press sm:px-10 sm:py-3.5"
          >
            {t(product.buttonTextEn, product.buttonTextBn) ||
              t("Get Lifetime Access", "লাইফটাইম অ্যাক্সেস নিন")}
          </button>

          {product.telegramLink ? (
            <a
              href={product.telegramLink}
              target="_blank"
              rel="noopener noreferrer"
              className="tap inline-flex items-center justify-center gap-2 rounded-md border border-(--hairline-strong) px-5 py-3.5 text-sm font-semibold text-ink-200 transition-colors hover:border-accent/40 hover:text-accent"
            >
              <Send aria-hidden="true" className="size-4" />
              {t("Ask first", "আগে জিজ্ঞাসা করুন")}
            </a>
          ) : null}
        </div>
      ) : null}
    </Reveal>
  );
}

function JumpNav({ products }: { products: ProductItem[] }) {
  const { t } = useLanguage();
  const scrollTo = useCallback((slug?: string) => {
    const id = slug || "products";
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  return (
    <div className="sticky top-[var(--header-h)] z-30 -mx-(--gutter) mb-8 overflow-x-auto border-b border-(--hairline) bg-ink-950/90 px-(--gutter) py-3 backdrop-blur-md">
      <nav aria-label={t("Jump to product", "প্রোডাক্টে যান")} className="flex gap-2">
        {products.map((p, i) => (
          <button
            key={p._id ?? p.id ?? i}
            type="button"
            onClick={() => scrollTo(p.slug || p._id || String(i))}
            className="tap shrink-0 rounded-md border border-(--hairline-strong) px-3 py-1.5 text-xs font-semibold text-ink-200 transition-colors hover:border-accent/40 hover:text-accent"
          >
            {t(p.titleEn, p.titleBn)}
          </button>
        ))}
      </nav>
    </div>
  );
}

export const ProductShowcase = ({ data }: { data?: unknown[] }) => {
  const { t, lang } = useLanguage();
  const router = useRouter();
  const setSelectedOrderContext = useStore((s) => s.setSelectedOrderContext);

  const products = ((data ?? []) as ProductItem[])
    .filter((p) => p?.visible !== false)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  const handleSelect = (product: ProductItem, plan: ProductPlan) => {
    setSelectedOrderContext({ product, plan });
    trackAddToCart({
      content_name: product.titleEn ?? "",
      value: plan.priceTk,
      currency: "BDT",
    });
    router.push("/checkout");
  };

  return (
    <Section id="products" titleId="products-title" lang={lang}>
      <SectionHeader
        titleId="products-title"
        lang={lang}
        eyebrow={t("Products", "প্রোডাক্ট")}
        title={t("Compare plans and pick yours", "প্ল্যান তুলনা করে আপনারটি বেছে নিন")}
        description={t(
          "Every feature is listed. Checkmarks show what's included in the selected plan.",
          "প্রতিটি ফিচার তালিকাভুক্ত। চেকমার্ক দেখায় নির্বাচিত প্ল্যানে কী কী রয়েছে।",
        )}
      />

      {products.length === 0 ? (
        <div className="surface mx-auto max-w-[52ch] px-6 py-12 text-center">
          <p className="text-sm text-ink-200">
            {t(
              "No products are published right now. The VIP membership above covers everything currently available.",
              "এই মুহূর্তে কোনো প্রোডাক্ট প্রকাশিত নেই। উপরের ভিআইপি মেম্বারশিপে বর্তমানে উপলব্ধ সবকিছু অন্তর্ভুক্ত।",
            )}
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-(--section-y)">
          {products.length >= 6 ? <JumpNav products={products} /> : null}

          {products.map((product, i) => (
            <div
              key={String(product._id ?? product.id ?? i)}
              id={product.slug || product._id || String(i)}
              className="flex flex-col gap-6"
            >
              <ProductCard
                product={product}
                onSelect={handleSelect}
                index={i}
              />
            </div>
          ))}
        </div>
      )}
    </Section>
  );
};

export default ProductShowcase;
