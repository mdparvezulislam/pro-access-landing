"use client";

import { Crown, Home, LayoutDashboard, Package } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import React from "react";

import { useLanguage } from "@/hooks/useLanguage";

/**
 * Mobile bottom navigation.
 *
 * Was five items, two of which ("VIP" and "VIP Access") pointed at the same
 * `/#vip` anchor — the highlighted one also floated above the bar with a -mt-4
 * offset, so its tap target overlapped the content behind it. Now four distinct
 * destinations, each clearing 44x44, inside the safe area.
 *
 * `layout.tsx` reserves `64px + env(safe-area-inset-bottom)` on <main> to match.
 */

interface BarItem {
  href: string;
  icon: React.ElementType;
  en: string;
  bn: string;
  exact?: boolean;
}

const ITEMS: BarItem[] = [
  { href: "/", icon: Home, en: "Home", bn: "হোম", exact: true },
  { href: "/#vip", icon: Crown, en: "VIP", bn: "ভিআইপি" },
  { href: "/#products", icon: Package, en: "Products", bn: "প্রোডাক্ট" },
  { href: "/dashboard", icon: LayoutDashboard, en: "Account", bn: "অ্যাকাউন্ট" },
];

export default function BottomBar() {
  const pathname = usePathname();
  const { t, lang } = useLanguage();

  if (pathname.startsWith("/admin") || pathname.startsWith("/affiliate")) {
    return null;
  }

  return (
    <nav
      aria-label={t("Primary", "প্রধান")}
      lang={lang}
      className="fixed inset-x-0 bottom-0 z-140 border-t border-(--hairline) bg-ink-950/95 backdrop-blur-md lg:hidden"
    >
      <ul className="safe-area-bottom flex items-stretch justify-around">
        {ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = item.exact
            ? pathname === item.href
            : pathname.startsWith(item.href.replace("/#", "/"));

          return (
            <li key={item.href} className="flex-1">
              <Link
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={`tap flex h-16 flex-col items-center justify-center gap-1 transition-colors ${
                  isActive ? "text-accent" : "text-ink-400 hover:text-ink-50"
                }`}
              >
                <Icon aria-hidden="true" className="size-5" />
                <span className="text-[10px] font-semibold">
                  {t(item.en, item.bn)}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
