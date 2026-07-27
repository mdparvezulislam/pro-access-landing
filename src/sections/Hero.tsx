"use client";

import { ArrowRight, Zap, ShieldCheck, Sparkles, Users, Globe, Star, Lock } from "lucide-react";
import Image from "next/image";
import React from "react";
import { motion } from "framer-motion";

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

export const Hero = ({ data, image, imageAlt }: HeroProps) => {
  const { t, lang } = useLanguage();
  const hero = (data ?? {}) as HeroData;

  const title = t(hero.titleEn, hero.titleBn) || t("Unlock Premium", "প্রিমিয়াম");
  const titleAccent = t(hero.titleAccentEn, hero.titleAccentBn) || t("Digital Access", "ডিজিটাল অ্যাক্সেস");
  const description =
    t(hero.descriptionEn, hero.descriptionBn) ||
    t(
      "Join 10,000+ Bangladeshi entrepreneurs, freelancers, and digital creators accessing top-tier AI tools, secret working methods, and lifetime resources at unbeatable prices.",
      "১০,০০০+ বাংলাদেশী উদ্যোক্তা, ফ্রিল্যান্সার এবং ডিজিটাল ক্রিয়েটরদের সাথে যোগ দিন এবং সেরা দামে প্রিমিয়াম এআই টুলস, সিক্রেট মেথড ও মেম্বারশিপ পান।"
    );
  const badge =
    t(hero.badgeEn, hero.badgeBn) ||
    t("BANGLADESH'S NO.1 PREMIUM VIP PLATFORM | 🏆 2026 EDITION", "বাংলাদেশের নং ১ প্রিমিয়াম ভিআইপি প্ল্যাটফর্ম | 🏆 ২০২৬ সংস্করণ");
  const cta1 = t(hero.cta1En, hero.cta1Bn) || t("Get VIP Access", "ভিআইপি অ্যাক্সেস নিন");
  const cta2 = t(hero.cta2En, hero.cta2Bn) || t("Explore Plans", "প্ল্যানসমূহ দেখুন");

  const defaultStats = [
    { valueEn: "10K+", valueBn: "১০কে+", labelEn: "Active Members", labelBn: "সক্রিয় সদস্য" },
    { valueEn: "500+", valueBn: "৫০০+", labelEn: "Premium Tools", labelBn: "প্রিমিয়াম টুলস" },
    { valueEn: "99.8%", valueBn: "৯৯.৮%", labelEn: "Success Rate", labelBn: "সফলতার হার" },
    { valueEn: "24/7", valueBn: "২৪/৭", labelEn: "VIP Support", labelBn: "ভিআইপি সাপোর্ট" },
  ];

  const stats = (hero.stats && hero.stats.length > 0 ? hero.stats : defaultStats).filter((s) => {
    const value = t(s.valueEn, s.valueBn);
    const label = t(s.labelEn, s.labelBn);
    return value.trim().length > 0 && label.trim().length > 0;
  });

  return (
    <section
      aria-labelledby="hero-title"
      lang={lang}
      className="relative overflow-hidden pt-20 pb-12 sm:pt-28 sm:pb-20 bg-[#020617] text-white"
    >
      {/* Background Glows & Mesh Grids */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
        <div className="absolute top-0 right-1/4 size-[500px] bg-purple-600/15 blur-[140px] rounded-full" />
        <div className="absolute bottom-0 left-10 size-[450px] bg-amber-500/10 blur-[130px] rounded-full" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-900/20 via-transparent to-transparent opacity-80" />
      </div>

      <div className="shell relative z-10 max-w-7xl mx-auto px-4 sm:px-6">
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
          
          {/* Left Column: Headlines & CTAs */}
          <div className="lg:col-span-7 flex flex-col items-start text-left">
            
            {/* Top Pill Badge matching screenshot */}
            <Reveal className="mb-4 sm:mb-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-purple-500/30 bg-purple-950/60 px-3.5 py-1.5 text-2xs sm:text-xs font-bold tracking-wider text-purple-300 shadow-[0_0_15px_rgba(168,85,247,0.2)]">
                <span className="size-2 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
                <span>🔥 {badge}</span>
              </div>
            </Reveal>

            {/* Giant Title */}
            <Reveal delay={60}>
              <h1
                id="hero-title"
                className="text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.1] text-white font-serif"
              >
                {title}
                <br />
                <span className="bg-gradient-to-r from-purple-400 via-pink-400 to-amber-300 bg-clip-text text-transparent">
                  {titleAccent}
                </span>
              </h1>
            </Reveal>

            {/* Sub-description */}
            <Reveal delay={120}>
              <p className="mt-4 sm:mt-6 max-w-xl text-sm sm:text-base lg:text-lg text-slate-300 leading-relaxed font-normal">
                {description}
              </p>
            </Reveal>

            {/* Action Buttons */}
            <Reveal
              delay={180}
              className="mt-6 sm:mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center"
            >
              <a
                href="#vip"
                className="tap group inline-flex items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-purple-600 via-indigo-600 to-purple-600 bg-pos-0 hover:bg-pos-100 px-7 py-3.5 text-xs sm:text-sm font-extrabold uppercase tracking-wider text-white transition-all duration-300 shadow-[0_0_25px_rgba(168,85,247,0.4)]"
              >
                <span>{cta1}</span>
                <ArrowRight
                  aria-hidden="true"
                  className="size-4 transition-transform duration-200 group-hover:translate-x-1"
                />
              </a>

              <a
                href="#products"
                className="tap inline-flex items-center justify-center gap-2 rounded-xl border border-slate-800 bg-slate-900/80 hover:border-purple-500/40 px-6 py-3.5 text-xs sm:text-sm font-extrabold uppercase tracking-wider text-slate-200 hover:text-white transition-all"
              >
                <span>{cta2}</span>
                <Zap className="size-4 text-amber-400" />
              </a>
            </Reveal>

            {/* Stats Row */}
            {stats.length > 0 ? (
              <Reveal
                delay={240}
                className="mt-8 sm:mt-12 grid w-full grid-cols-2 gap-x-4 gap-y-4 border-t border-slate-800/80 pt-6 sm:pt-8 sm:grid-cols-4"
              >
                {stats.map((stat, i) => (
                  <div key={i} className="flex flex-col gap-0.5">
                    <span className="text-xl sm:text-2xl font-extrabold text-white font-mono tracking-tight">
                      {t(stat.valueEn, stat.valueBn)}
                    </span>
                    <span className="text-2xs font-bold tracking-wider text-slate-400 uppercase">
                      {t(stat.labelEn, stat.labelBn)}
                    </span>
                  </div>
                ))}
              </Reveal>
            ) : null}
          </div>

          {/* Right Column: Premium Animated Dashboard Card Graphic */}
          <div className="lg:col-span-5 relative mt-4 lg:mt-0">
            <Reveal delay={120} className="relative">
              
              {/* Main Glass Card */}
              <div className="relative overflow-hidden rounded-3xl border border-purple-500/30 bg-[#0B0E1B]/90 p-5 sm:p-8 backdrop-blur-xl shadow-2xl">
                
                {/* Top Right Floating Chip: Verified Secure Network */}
                <div className="absolute top-4 right-4 flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-950/60 px-3 py-1 text-[10px] font-bold text-emerald-400 shadow-md">
                  <ShieldCheck className="size-3.5" />
                  <span>{t("Verified SECURE NETWORK", "ভেরিফাইড সিকিউর নেটওয়ার্ক")}</span>
                </div>

                {/* Top Left Spark Tile */}
                <div className="size-12 rounded-2xl bg-gradient-to-br from-purple-500/20 to-indigo-600/20 border border-purple-500/40 flex items-center justify-center text-purple-400 mb-6 shadow-lg">
                  <Sparkles className="size-6" />
                </div>

                {/* Live Activity Progress bar animation */}
                <div className="space-y-2 mb-6">
                  <div className="flex items-center justify-between text-2xs font-bold uppercase tracking-wider text-slate-400">
                    <span>{t("LIVE VIP METRICS", "লাইভ ভিআইপি মেট্রিক্স")}</span>
                    <span className="text-purple-400">99.8% SLA</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-900 overflow-hidden border border-slate-800">
                    <motion.div
                      initial={{ width: "20%" }}
                      animate={{ width: "85%" }}
                      transition={{ duration: 1.5, repeat: Infinity, repeatType: "reverse" }}
                      className="h-full rounded-full bg-gradient-to-r from-purple-500 via-indigo-500 to-amber-400 shadow-[0_0_10px_rgba(168,85,247,0.8)]"
                    />
                  </div>
                </div>

                {/* Inner Cards Grid */}
                <div className="grid grid-cols-2 gap-3 mb-4">
                  <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800/90 text-center space-y-1">
                    <Users className="size-5 text-purple-400 mx-auto mb-1" />
                    <p className="text-xl font-extrabold text-white font-mono">10K+</p>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{t("MEMBERS", "সদস্য")}</p>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800/90 text-center space-y-1">
                    <Globe className="size-5 text-amber-400 mx-auto mb-1" />
                    <p className="text-xl font-extrabold text-white font-mono">500+</p>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{t("TOOLS & METHODS", "টুলস ও মেথড")}</p>
                  </div>
                </div>

                {/* Bottom Floating Badge: Top Rated Community Choice */}
                <div className="p-3.5 rounded-2xl bg-gradient-to-r from-purple-950/60 to-slate-950/80 border border-purple-500/30 flex items-center gap-3">
                  <div className="size-8 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center justify-center shrink-0">
                    <Star className="size-4 fill-amber-400" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-white">{t("Top Rated Community Choice", "টপ রেটেড কমিউনিটি চয়েস")}</p>
                    <p className="text-[10px] text-slate-400 font-medium">{t("100% Satisfaction Guarantee", "১০০% স্যাটিসফ্যাকশন গ্যারান্টি")}</p>
                  </div>
                </div>
              </div>
            </Reveal>
          </div>

        </div>
      </div>
    </section>
  );
};

export default Hero;
