"use client";

import { CheckCircle2, Crown, Rocket, Send, Sparkles, X, Zap } from "lucide-react";
import { usePathname } from "next/navigation";
import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { createPortal } from "react-dom";

import { useDialogA11y } from "@/hooks/useDialogA11y";
import { useLanguage } from "@/hooks/useLanguage";
import { trackEvent } from "@/lib/analytics";
import {
  releaseSlot,
  requestSlot,
  useActivePopup,
} from "@/lib/popup-manager";
import { resolveTelegramUrl } from "@/lib/telegram-link";

const COPY = {
  badgeEn: "🔥 OFFICIAL VIP COMMUNITY",
  badgeBn: "🔥 অফিশিয়াল ভিআইপি কমিউনিটি",
  headingEn: "Join Official Telegram Channel for Secret Methods & VIP Access!",
  headingBn: "অফিশিয়াল টেলিগ্রাম চ্যানেলে জয়েন করুন এবং গোপন মেথড ও সাপোর্ট পান!",
  subheadingEn: "Get instant access to 100+ working methods, AI tools suite, and 24/7 dedicated mentorship.",
  subheadingBn: "১০০+ সিক্রেট ওয়ার্কিং মেথড, প্রিমিয়াম এআই টুলস এবং ২৪/৭ স্পেশাল মেন্টরশিপ সাপোর্ট একসাথে পেতে যুক্ত থাকুন।",
  liveBadgeEn: "2,840+ Active VIP Members",
  liveBadgeBn: "২,৮৪০+ সক্রিয় ভিআইপি মেম্বার",
  ctaEn: "JOIN TELEGRAM VIP NOW",
  ctaBn: "ভিআইপি টেলিগ্রামে জয়েন করুন",
  secondaryEn: "Or Talk to Admin First",
  secondaryBn: "অথবা অ্যাডমিনের সাথে কথা বলুন",
  closeEn: "Close",
  closeBn: "বন্ধ করুন",
  products: [
    {
      icon: Zap,
      titleEn: "Method Hub - 100+ Secret Methods",
      titleBn: "মেথড হাব - ১০০+ সিক্রেট মেথড",
      descEn: "Stripe, PayPal & Payment Gateway Unlock",
      descBn: "স্ট্রাইপ, পেপাল ও আন্তর্জাতিক পেমেন্ট সমাধান",
    },
    {
      icon: Crown,
      titleEn: "VIP Mastermind & Mentorship Batch",
      titleBn: "ভিআইপি মাস্টারমাইন্ড এবং মেন্টরশিপ ব্যাচ",
      descEn: "Personal Guidance & Live Strategy Sessions",
      descBn: "ব্যক্তিগত গাইডেন্স ও সিক্রেট বিজনেস কৌশল",
    },
    {
      icon: Rocket,
      titleEn: "Ultimate AI & Tools Suite",
      titleBn: "আলটিমেট এআই ও টুলস স্যুট",
      descEn: "ChatGPT Plus, Canva Pro & 5TB Drive",
      descBn: "চ্যাটজিপিটি প্লাস, ক্যানভা প্রো ও ৫টিবি ড্রাইভ",
    },
  ],
} as const;

const TIMER_MS = 1500;
const SCROLL_FRACTION = 0.2;
const SWIPE_DISMISS_PX = 60;

const BLOCKED_PREFIXES = ["/checkout", "/admin", "/dashboard", "/affiliate"];

export type TriggerReason = "timer" | "scroll" | "exit_intent";

const MOBILE_QUERY = "(max-width: 767px)";

let mobileMql: MediaQueryList | null = null;
function getMobileMql(): MediaQueryList | null {
  if (typeof window === "undefined") return null;
  if (!mobileMql) mobileMql = window.matchMedia(MOBILE_QUERY);
  return mobileMql;
}
const subscribeMobile = (onChange: () => void): (() => void) => {
  const mql = getMobileMql();
  if (!mql) return () => {};
  mql.addEventListener("change", onChange);
  return () => mql.removeEventListener("change", onChange);
};
const getMobileSnapshot = () => getMobileMql()?.matches ?? false;
const getMobileServerSnapshot = () => false;

function prefersReducedMotion(): boolean {
  try {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return false;
  }
}

function anotherOverlayIsOpen(): boolean {
  try {
    const { overflow, position } = document.body.style;
    if (overflow === "hidden" || position === "fixed") return true;
    return Boolean(
      document.querySelector('[role="dialog"][aria-modal="true"]'),
    );
  } catch {
    return false;
  }
}

export interface TelegramInvitePopupProps {
  telegramLink?: unknown;
  delayMs?: number;
  scrollFraction?: number;
}

export default function TelegramInvitePopup({
  telegramLink,
  delayMs = TIMER_MS,
  scrollFraction = SCROLL_FRACTION,
}: TelegramInvitePopupProps) {
  const { t, lang } = useLanguage();
  const pathname = usePathname();
  const isMobile = useSyncExternalStore(
    subscribeMobile,
    getMobileSnapshot,
    getMobileServerSnapshot,
  );

  const activePopup = useActivePopup();
  const open = activePopup === "telegramInvite";

  const [trigger, setTrigger] = useState<TriggerReason | null>(null);
  const [entered, setEntered] = useState(false);
  const [dragY, setDragY] = useState(0);

  const panelRef = useRef<HTMLDivElement>(null);
  const dragOrigin = useRef<number | null>(null);

  const href =
    resolveTelegramUrl(telegramLink) ??
    resolveTelegramUrl(process.env.NEXT_PUBLIC_TELEGRAM_LINK) ??
    "https://t.me/Agent_47VIP";

  const routeBlocked = BLOCKED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );

  useEffect(() => {
    if (!href || routeBlocked) return;

    let fired = false;

    const fire = (reason: TriggerReason) => {
      if (fired || anotherOverlayIsOpen()) return;
      fired = true;
      setTrigger(reason);
      requestSlot("telegramInvite");
      trackEvent("telegram_invite_shown", { trigger_reason: reason });
    };

    const timer = window.setTimeout(() => fire("timer"), delayMs);

    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        ticking = false;
        const max =
          document.documentElement.scrollHeight - window.innerHeight;
        if (max > 0 && window.scrollY / max >= scrollFraction) fire("scroll");
      });
    };

    const onMouseOut = (event: MouseEvent) => {
      if (event.clientY <= 0 && !event.relatedTarget) fire("exit_intent");
    };

    if (isMobile) {
      window.addEventListener("scroll", onScroll, { passive: true });
    } else {
      document.addEventListener("mouseout", onMouseOut);
    }

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("mouseout", onMouseOut);
    };
  }, [href, routeBlocked, isMobile, delayMs, scrollFraction]);

  useEffect(() => {
    if (!open) return;
    const frame = window.requestAnimationFrame(() => setEntered(true));
    return () => {
      window.cancelAnimationFrame(frame);
      setEntered(false);
    };
  }, [open]);

  const finish = useCallback(() => {
    setDragY(0);
    dragOrigin.current = null;
    setEntered(false);
    const exitMs = prefersReducedMotion() ? 0 : 200;
    window.setTimeout(() => releaseSlot("telegramInvite"), exitMs);
  }, []);

  const handleDismiss = useCallback(() => {
    trackEvent("telegram_invite_dismissed", {
      trigger_reason: trigger ?? "unknown",
    });
    finish();
  }, [finish, trigger]);

  const handleClick = useCallback(() => {
    trackEvent("telegram_invite_clicked", {
      trigger_reason: trigger ?? "unknown",
    });
    finish();
  }, [finish, trigger]);

  useDialogA11y(open, handleDismiss, panelRef);

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!isMobile) return;
    if ((event.target as HTMLElement).closest("a,button")) return;
    dragOrigin.current = event.clientY;
  };
  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (dragOrigin.current === null) return;
    const delta = event.clientY - dragOrigin.current;
    if (delta > 0) setDragY(delta);
  };
  const onPointerUp = () => {
    if (dragOrigin.current === null) return;
    dragOrigin.current = null;
    if (dragY > SWIPE_DISMISS_PX) handleDismiss();
    else setDragY(0);
  };

  if (!open || !href) return null;
  if (typeof document === "undefined") return null;

  const dragging = dragY > 0;

  return createPortal(
    <div
      className="fixed inset-0 z-190 flex justify-center max-md:items-end md:items-center p-3 sm:p-6 overflow-y-auto"
      lang={lang}
    >
      <div
        data-open={entered}
        onClick={handleDismiss}
        className="dlg-scrim absolute inset-0 bg-slate-950/85 backdrop-blur-md transition-opacity duration-300"
      />

      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="tg-invite-title"
        aria-describedby="tg-invite-body"
        data-open={entered}
        data-dragging={dragging}
        data-testid="telegram-invite"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        style={dragging ? { transform: `translateY(${dragY}px)` } : undefined}
        className={[
          "relative w-full max-w-lg rounded-3xl border border-amber-500/30 bg-slate-900/95 p-6 shadow-2xl backdrop-blur-xl transition-all duration-300",
          "shadow-[0_0_50px_rgba(245,158,11,0.25)]",
          entered ? "opacity-100 scale-100 translate-y-0" : "opacity-0 scale-95 translate-y-4",
        ].join(" ")}
      >
        <div
          aria-hidden="true"
          className="mx-auto mb-3 h-1.5 w-12 shrink-0 rounded-full bg-slate-700 md:hidden"
        />

        <button
          type="button"
          onClick={handleDismiss}
          aria-label={t(COPY.closeEn, COPY.closeBn)}
          className="absolute top-4 right-4 inline-flex size-9 items-center justify-center rounded-xl bg-white/5 text-slate-400 hover:bg-white/10 hover:text-white transition-all"
        >
          <X aria-hidden="true" className="size-5" />
        </button>

        {/* Header Badges */}
        <div className="flex items-center gap-2 mb-4">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-500/10 text-amber-400 border border-amber-500/30">
            <Sparkles className="size-3" />
            {t(COPY.badgeEn, COPY.badgeBn)}
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20">
            <span className="size-2 rounded-full bg-emerald-400 animate-pulse" />
            {t(COPY.liveBadgeEn, COPY.liveBadgeBn)}
          </span>
        </div>

        {/* Title & Telegram Mark */}
        <div className="flex items-start gap-4 mb-4">
          <div className="relative shrink-0">
            <div className="absolute inset-0 rounded-full bg-[#0088cc] blur-md opacity-50 animate-pulse" />
            <TelegramMark />
          </div>
          <div>
            <h2
              id="tg-invite-title"
              className="text-lg sm:text-xl font-black tracking-tight text-white leading-snug"
            >
              {t(COPY.headingEn, COPY.headingBn)}
            </h2>
            <p
              id="tg-invite-body"
              className="mt-1 text-xs sm:text-sm text-slate-300 leading-relaxed"
            >
              {t(COPY.subheadingEn, COPY.subheadingBn)}
            </p>
          </div>
        </div>

        {/* 3 Products Showcase Cards inside Popup */}
        <div className="grid gap-2.5 my-5">
          {COPY.products.map((prod, idx) => {
            const Icon = prod.icon;
            return (
              <div
                key={idx}
                className="flex items-center gap-3 p-3 rounded-2xl bg-white/[0.03] border border-white/5 hover:border-amber-500/30 hover:bg-white/[0.06] transition-all"
              >
                <div className="size-8 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center shrink-0">
                  <Icon className="size-4 text-amber-400" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-white truncate">
                    {t(prod.titleEn, prod.titleBn)}
                  </p>
                  <p className="text-[11px] text-slate-400 truncate">
                    {t(prod.descEn, prod.descBn)}
                  </p>
                </div>
                <CheckCircle2 className="size-4 text-amber-400 shrink-0 opacity-80" />
              </div>
            );
          })}
        </div>

        {/* Big Pulsing Telegram CTA Button */}
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          onClick={handleClick}
          className="group relative flex w-full items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-[#0088cc] via-[#0099e6] to-[#0077bb] px-6 py-4 text-sm font-black text-white uppercase tracking-wider shadow-lg shadow-[#0088cc]/30 hover:shadow-[#0088cc]/50 hover:scale-[1.02] active:scale-[0.98] transition-all duration-200"
        >
          <Send className="size-5 transition-transform group-hover:translate-x-1" />
          <span>{t(COPY.ctaEn, COPY.ctaBn)}</span>
        </a>

        <div className="mt-3 text-center">
          <button
            type="button"
            onClick={handleDismiss}
            className="text-xs text-slate-400 hover:text-white transition-colors"
          >
            {t("Maybe later", "পরে দেখুন")}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

function TelegramMark() {
  return (
    <svg
      viewBox="0 0 240 240"
      role="img"
      aria-label="Telegram"
      className="size-12 shrink-0"
    >
      <circle cx="120" cy="120" r="120" fill="#0088cc" />
      <path
        fill="#c8daea"
        d="M98 175c-3.888 0-3.227-1.468-4.568-5.17L82 132.207 170 80"
      />
      <path
        fill="#a9c9dd"
        d="M98 175c3 0 4.325-1.372 6-3l16-15.558-19.958-12.035"
      />
      <path
        fill="#fff"
        d="M100.04 144.41l48.36 35.729c5.519 3.045 9.501 1.468 10.876-5.123l19.685-92.763c2.015-8.081-3.08-11.746-8.36-9.349l-115.59 44.571c-7.89 3.165-7.843 7.567-1.438 9.528l29.663 9.259 68.673-43.325c3.242-1.966 6.218-.91 3.776 1.258z"
      />
    </svg>
  );
}
