"use client";

import { Check, ExternalLink, Lock, Send, Gem, Crown, Bot, ShieldCheck, ScrollText } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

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

// 3 Theme presets for 3 products
const THEMES = [
  // Theme 0: Cyber Sapphire & Purple Glow (Method Hub)
  {
    icon: Gem,
    cardBg: "bg-[#0B0E1B]/95 border-purple-500/30 shadow-[0_0_40px_rgba(168,85,247,0.15)]",
    glowGradient: "from-purple-600/20 via-indigo-600/10 to-transparent",
    badgeStyle: "bg-purple-500/20 text-purple-300 border-purple-500/40 shadow-[0_0_10px_rgba(168,85,247,0.3)]",
    iconBg: "bg-gradient-to-br from-purple-500 to-indigo-600 text-white shadow-[0_0_20px_rgba(168,85,247,0.5)]",
    checkPillActive: "bg-purple-600 text-white shadow-[0_0_10px_rgba(168,85,247,0.7)]",
    checkPillInactive: "bg-slate-800 text-slate-400",
    bulletCardActive: "border-purple-500/40 bg-purple-950/40 text-white shadow-[0_0_12px_rgba(168,85,247,0.1)]",
    bulletCardInactive: "border-slate-800/80 bg-slate-900/40 text-slate-300",
    proofBtn: "border-purple-500/30 bg-purple-500/10 text-purple-300 hover:bg-purple-500/20 hover:border-purple-500/50 shadow-[0_0_15px_rgba(168,85,247,0.2)]",
    btnStyle: "bg-gradient-to-r from-purple-600 to-indigo-600 text-white hover:from-purple-500 hover:to-indigo-500 shadow-[0_0_25px_rgba(168,85,247,0.4)]",
    scrollTrack: "rgba(168, 85, 247, 0.4)",
    accentText: "text-purple-400",
  },
  // Theme 1: Royal Amber & Golden Glow (VIP Pro Access X)
  {
    icon: Crown,
    cardBg: "bg-[#0E0C18]/95 border-amber-500/30 shadow-[0_0_40px_rgba(245,158,11,0.15)]",
    glowGradient: "from-amber-500/20 via-orange-500/10 to-transparent",
    badgeStyle: "bg-amber-500/20 text-amber-300 border-amber-500/40 shadow-[0_0_10px_rgba(245,158,11,0.3)]",
    iconBg: "bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 shadow-[0_0_20px_rgba(245,158,11,0.5)]",
    checkPillActive: "bg-amber-500 text-slate-950 shadow-[0_0_10px_rgba(245,158,11,0.7)]",
    checkPillInactive: "bg-slate-800 text-slate-400",
    bulletCardActive: "border-amber-500/40 bg-amber-950/40 text-white shadow-[0_0_12px_rgba(245,158,11,0.1)]",
    bulletCardInactive: "border-slate-800/80 bg-slate-900/40 text-slate-300",
    proofBtn: "border-amber-500/30 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20 hover:border-amber-500/50 shadow-[0_0_15px_rgba(245,158,11,0.2)]",
    btnStyle: "bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 hover:from-amber-400 hover:to-orange-400 shadow-[0_0_25px_rgba(245,158,11,0.4)]",
    scrollTrack: "rgba(245, 158, 11, 0.4)",
    accentText: "text-amber-400",
  },
  // Theme 2: Neon Cyan & Cyber Matrix (AI & Tools Suite)
  {
    icon: Bot,
    cardBg: "bg-[#0A101C]/95 border-cyan-500/30 shadow-[0_0_40px_rgba(6,182,212,0.15)]",
    glowGradient: "from-cyan-500/20 via-blue-600/10 to-transparent",
    badgeStyle: "bg-cyan-500/20 text-cyan-300 border-cyan-500/40 shadow-[0_0_10px_rgba(6,182,212,0.3)]",
    iconBg: "bg-gradient-to-br from-cyan-400 to-blue-500 text-slate-950 shadow-[0_0_20px_rgba(6,182,212,0.5)]",
    checkPillActive: "bg-cyan-500 text-slate-950 shadow-[0_0_10px_rgba(6,182,212,0.7)]",
    checkPillInactive: "bg-slate-800 text-slate-400",
    bulletCardActive: "border-cyan-500/40 bg-cyan-950/40 text-white shadow-[0_0_12px_rgba(6,182,212,0.1)]",
    bulletCardInactive: "border-slate-800/80 bg-slate-900/40 text-slate-300",
    proofBtn: "border-cyan-500/30 bg-cyan-500/10 text-cyan-300 hover:bg-cyan-500/20 hover:border-cyan-500/50 shadow-[0_0_15px_rgba(6,182,212,0.2)]",
    btnStyle: "bg-gradient-to-r from-cyan-400 to-blue-500 text-slate-950 hover:from-cyan-300 hover:to-blue-400 shadow-[0_0_25px_rgba(6,182,212,0.4)]",
    scrollTrack: "rgba(6, 182, 212, 0.4)",
    accentText: "text-cyan-400",
  },
];

function Legend({ accentText }: { accentText: string }) {
  const { t } = useLanguage();
  return (
    <div
      aria-hidden="true"
      className="mb-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-2xs sm:text-xs text-slate-300"
    >
      <span className="inline-flex items-center gap-1.5 font-medium">
        <span className="size-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
        {t("Included Feature", "অন্তর্ভুক্ত ফিচার")}
      </span>
      <span className="inline-flex items-center gap-1.5 text-slate-400">
        <Lock className="size-3.5 text-slate-400" />
        {t("Additional Detail", "অতিরিক্ত তথ্য")}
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
      { threshold: 0.01, ...options },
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
  const { t } = useLanguage();
  const { convertPrice, currentCurrency } = useCurrencyStore();

  const theme = THEMES[index % THEMES.length];
  const IconComponent = theme.icon;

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
    <Reveal as="article" delay={Math.min(index, 3) * 80} className="contents">
      <div
        ref={cardRef}
        className={`relative overflow-hidden rounded-2xl sm:rounded-3xl border backdrop-blur-xl transition-all duration-500 ${theme.cardBg}`}
      >
        {/* Background ambient glow effect */}
        <div
          className={`pointer-events-none absolute -top-32 -left-32 size-96 rounded-full bg-gradient-to-br ${theme.glowGradient} blur-3xl opacity-60`}
        />

        <div className="relative z-10 flex flex-col gap-4 sm:gap-6 p-3.5 sm:p-6 lg:p-8">
          
          {/* ---- Header row ---- */}
          <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
            
            {/* Left: Gem/Crown icon badge + Title + Subtitle */}
            <div className="flex items-start gap-3 sm:gap-4">
              {/* Animated 3D/Glowing Badge */}
              <div
                className={`size-11 sm:size-16 shrink-0 rounded-xl sm:rounded-2xl flex items-center justify-center border border-white/15 ${theme.iconBg}`}
              >
                <IconComponent className="size-5 sm:size-8" />
              </div>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  {badge ? (
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] sm:text-2xs font-extrabold tracking-wider uppercase border ${theme.badgeStyle}`}
                    >
                      <span>⚡</span> {badge}
                    </span>
                  ) : null}
                </div>

                <h2 className="text-lg sm:text-2xl lg:text-3xl font-extrabold tracking-tight text-white font-serif leading-tight">
                  {title}
                </h2>
                {valueStatement ? (
                  <p className="mt-0.5 sm:mt-1 text-xs sm:text-sm text-slate-300 max-w-xl leading-snug sm:leading-relaxed">
                    {valueStatement}
                  </p>
                ) : null}
              </div>
            </div>

            {/* Right: Top right prompt & Telegram verified proof button */}
            <div className="flex flex-col items-start lg:items-end gap-2 shrink-0">
              <span className="text-2xs text-slate-400 font-medium">
                {t(
                  "Get access to everything you need to start your digital journey.",
                  "আপনার ডিজিটাল যাত্রা শুরু করতে প্রয়োজনীয় সব অ্যাক্সেস পান।"
                )}
              </span>

              {product.tgPostLink ? (
                <a
                  href={product.tgPostLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`tap inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg sm:rounded-xl text-2xs font-extrabold uppercase tracking-wider border transition-all ${theme.proofBtn}`}
                >
                  <ShieldCheck className="size-3.5 text-emerald-400" />
                  <span>{t("VERIFIED PROOF", "ভেরিফাইড প্রুফ")}</span>
                  <ExternalLink className="size-3" />
                </a>
              ) : (
                <a
                  href={product.telegramLink || "https://t.me/Agent_47VIP"}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`tap inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg sm:rounded-xl text-2xs font-extrabold uppercase tracking-wider border transition-all ${theme.proofBtn}`}
                >
                  <ShieldCheck className="size-3.5 text-emerald-400" />
                  <span>{t("OFFICIAL TELEGRAM", "অফিশিয়াল টেলিগ্রাম")}</span>
                  <ExternalLink className="size-3" />
                </a>
              )}
            </div>
          </div>

          {/* ---- Feature Grid Header & List ---- */}
          {bullets.length > 0 && mountGrid ? (
            <div>
              <div className="mb-2 flex items-center justify-between">
                <h3 className="flex items-center gap-1.5 text-2xs sm:text-xs font-bold tracking-widest text-slate-300 uppercase">
                  <ScrollText className={`size-3.5 ${theme.accentText}`} aria-hidden="true" />
                  <span>{t("PRODUCT HIGHLIGHTS", "প্রোডাক্ট হাইলাইটস")}</span>
                </h3>
                <span className={`text-2xs font-bold px-2 py-0.5 rounded bg-slate-900 border border-slate-800 ${theme.accentText}`}>
                  {bullets.length} {t("Items", "টি")}
                </span>
              </div>

              <Legend accentText={theme.accentText} />

              {/* Compact Fixed Height Container for Mobile */}
              <div
                id={gridId}
                role="region"
                aria-label={t("Feature list", "ফিচার তালিকা")}
                className="max-h-[360px] sm:max-h-[380px] overflow-y-auto overscroll-contain rounded-xl sm:rounded-2xl border border-slate-800/80 bg-slate-950/70 p-2 sm:p-4"
                style={{
                  scrollbarWidth: "thin",
                  scrollbarColor: `${theme.scrollTrack} transparent`,
                }}
              >
                <ul className="grid gap-1.5 sm:gap-2 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
                  {bullets.map((b) => {
                    const isHighlighted = b.highlighted === true;
                    return (
                      <motion.li
                        key={b.id}
                        whileHover={{ scale: 1.01, transition: { duration: 0.15 } }}
                        className={`flex items-start gap-2 rounded-lg sm:rounded-xl border px-2.5 py-2 sm:px-3 sm:py-2.5 transition-all ${
                          isHighlighted ? theme.bulletCardActive : theme.bulletCardInactive
                        }`}
                      >
                        {isHighlighted ? (
                          <div className={`size-4.5 sm:size-5 rounded-full grid place-items-center shrink-0 mt-0.5 ${theme.checkPillActive}`}>
                            <Check strokeWidth={3} className="size-2.5 sm:size-3" />
                          </div>
                        ) : (
                          <div className={`size-4.5 sm:size-5 rounded-full grid place-items-center shrink-0 mt-0.5 ${theme.checkPillInactive}`}>
                            <Check strokeWidth={2.5} className="size-2.5 sm:size-3" />
                          </div>
                        )}
                        <span
                          className={`text-xs sm:text-sm leading-snug ${
                            isHighlighted ? "font-semibold text-white" : "font-normal text-slate-300"
                          }`}
                        >
                          {t(b.textEn, b.textBn)}
                        </span>
                      </motion.li>
                    );
                  })}
                </ul>
              </div>
              <p className="mt-1.5 text-center text-[10px] text-slate-400 font-medium">
                📜 {t("Scroll inside box to view all features", "সব ফিচার দেখতে বক্সের ভেতরে স্ক্রল করুন")} ({bullets.length} {t("items", "টি")})
              </p>
            </div>
          ) : null}
        </div>

        {/* ---- Pricing + CTA Bar ---- */}
        {selected ? (
          <div className="flex flex-col gap-3 border-t border-slate-800/80 bg-slate-950/60 p-3.5 sm:p-6 lg:p-7 sm:flex-row sm:items-center sm:justify-between">
            
            {/* Left: Plan selector tabs & price tag */}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
              {plans.length > 1 ? (
                <div className="flex w-full flex-wrap gap-1.5 mb-1">
                  {plans.map((plan: any) => {
                    const isSelected = plan.id === selectedId;
                    return (
                      <button
                        key={plan.id}
                        type="button"
                        onClick={() => setSelectedId(plan.id)}
                        className={`tap rounded-lg px-2.5 py-1 text-2xs sm:text-xs font-bold transition-all ${
                          isSelected
                            ? `${theme.btnStyle} scale-105`
                            : "border border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700"
                        }`}
                      >
                        {t(plan.nameEn, plan.nameBn)}
                      </button>
                    );
                  })}
                </div>
              ) : null}

              <div className="flex flex-wrap items-baseline gap-2 sm:gap-3">
                {selected.originalPriceTk && selected.originalPriceTk > selected.priceTk ? (
                  <>
                    <span className="tnum text-xs sm:text-base text-slate-400 line-through">
                      {convertPrice(selected.originalPriceTk).amount}
                    </span>
                    <span className="rounded-full bg-emerald-500/15 border border-emerald-500/30 px-1.5 py-0.5 text-[10px] font-extrabold text-emerald-400">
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

                <span className="tnum flex items-baseline gap-1 text-xl sm:text-3xl font-extrabold text-white">
                  {convertPrice(selected.priceTk).amount}
                  <span className="text-xs font-normal text-slate-400">
                    {convertPrice(selected.priceTk).currency}
                  </span>
                </span>

                {currentCurrency === "USDT" && selected.priceTk ? (
                  <span className="tnum text-[10px] text-slate-400 font-mono">
                    ≈ {selected.priceTk.toLocaleString()} BDT
                  </span>
                ) : null}
              </div>
            </div>

            {/* Right: CTA buttons */}
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={() => onSelect(product, selected)}
                className={`tap inline-flex shrink-0 items-center justify-center gap-2 rounded-xl px-6 py-3 text-xs sm:text-sm font-extrabold uppercase tracking-wider transition-all duration-300 ${theme.btnStyle}`}
              >
                {t(product.buttonTextEn, product.buttonTextBn) ||
                  t("Get Lifetime Access", "লাইফটাইম অ্যাক্সেস নিন")}
              </button>

              {product.telegramLink ? (
                <a
                  href={product.telegramLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="tap inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900/80 px-4 py-3 text-xs font-bold text-slate-300 transition-colors hover:border-slate-700 hover:text-white"
                >
                  <Send aria-hidden="true" className="size-3.5 text-sky-400" />
                  <span>{t("Ask First", "আগে জিজ্ঞাসা করুন")}</span>
                </a>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>
    </Reveal>
  );
}

export function ProductShowcase({ data }: { data?: unknown[] }) {
  const { t, lang } = useLanguage();
  const router = useRouter();
  const setSelectedOrderContext = useStore((s) => s.setSelectedOrderContext);

  const rawProducts = (data ?? []) as ProductItem[];
  const products = rawProducts.filter((p) => p.visible !== false);

  const handleSelect = useCallback(
    (product: ProductItem, plan: ProductPlan) => {
      trackAddToCart({
        content_name: product.titleEn ?? "VIP Product",
        content_category: "Product",
        content_ids: [product._id ?? product.id ?? "prod"],
        value: plan.priceTk,
        currency: "BDT",
      });

      setSelectedOrderContext({
        product,
        selectedPlan: plan,
      });

      router.push("/checkout");
    },
    [router, setSelectedOrderContext],
  );

  if (products.length === 0) return null;

  return (
    <Section id="products" titleId="products-title" lang={lang}>
      <SectionHeader
        titleId="products-title"
        eyebrow={t("Core Offerings", "প্রধান অফারসমূহ")}
        title={t("Flagship digital access suites", "আমাদের ফ্ল্যাগশিপ ডিজিটাল স্যুটসমূহ")}
        description={t(
          "Pick a suite below to view exact contents and pricing. One-time payment, instant verification by an admin, and full Telegram delivery.",
          "আপনার প্রয়োজনীয় স্যুট সিলেক্ট করুন। ওয়ান-টাইম পেমেন্ট, অ্যাডমিন দ্বারা দ্রুত ভেরিফিকেশন এবং টেলিগ্রামে ইনস্ট্যান্ট অ্যাক্সেস।",
        )}
      />

      {/* Jump nav for multi-product lists */}
      {products.length >= 3 ? (
        <nav
          aria-label={t("Products jump navigation", "প্রোডাক্ট দ্রুত নেভিগেশন")}
          className="mb-6 flex flex-wrap items-center justify-center gap-1.5"
        >
          {products.map((p, i) => (
            <a
              key={p._id ?? p.id ?? i}
              href={`#grid-${p._id ?? p.id ?? i}`}
              className="tap rounded-full border border-slate-800 bg-slate-900/80 px-3 py-1 text-2xs font-bold text-slate-300 transition-all hover:border-purple-500/40 hover:text-white"
            >
              {t(p.titleEn, p.titleBn)}
            </a>
          ))}
        </nav>
      ) : null}

      <div className="flex flex-col gap-6 sm:gap-10">
        {products.map((p, i) => (
          <ProductCard
            key={p._id ?? p.id ?? i}
            product={p}
            onSelect={handleSelect}
            index={i}
          />
        ))}
      </div>
    </Section>
  );
}

export default ProductShowcase;
